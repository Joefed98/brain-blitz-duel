/** Local disposable stage only. bun scripts/room-playthrough/reading-tour.ts stage.json 10
 * Set ONE_SCREEN=1 for one measured seat per deal, alternating sizes.
 * IN_PAGE=1 sends the measured seats through the mounted game, with the
 * observer installed in the lobby. Without it, submit all seats externally.
 * Other seats submit through the server and report ready at the boundary.
 * One first-round reveal and overall board in each independent deal.
 * Set up at play. Never advance the browser clock or Continue. */
import { chromium, type Page } from "playwright";
import postgres from "postgres";
import {
  ANON_KEY,
  SERVICE_KEY,
  userToken,
  installServerFnPlugin,
  callServerFn,
} from "../server-fn-harness";
import { mergePuzzle, splitPuzzle } from "../../src/lib/duel/secrets";
import { pageSampler } from "./sampler";
import { planFor } from "./answers";
import type { PuzzleData } from "../../src/lib/duel/types";
import { handMs, settleMs } from "../../src/lib/duel/momentTimings";

const stage = await Bun.file(process.argv[2]!).json();
if (
  !/^http:\/\/127\.0\.0\.1:\d+$/.test(stage.origin) ||
  !/^http:\/\/127\.0\.0\.1:\d+$/.test(stage.restUrl) ||
  !/^\/tmp\/room-playthrough-[\w-]+$/.test(stage.socketDir)
)
  throw Error("Need a local stage");
process.env.SUPABASE_URL = stage.restUrl;
process.env.SUPABASE_PUBLISHABLE_KEY = ANON_KEY;
process.env.SUPABASE_SERVICE_ROLE_KEY = SERVICE_KEY;
await installServerFnPlugin();
const duel = await import("../../src/lib/duel/duel.functions");
const sql = postgres({
  path: stage.socketDir + "/.s.PGSQL.5432",
  user: "postgres",
  database: "postgres",
});
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM ?? "/usr/bin/chromium",
  args: ["--disable-gpu"],
});

async function watcher(id: string, width: number, code: string, errors: string[]) {
  const p = await browser.newPage({
    viewport: { width, height: width === 390 ? 844 : 667 },
    isMobile: true,
    hasTouch: true,
    serviceWorkers: "block",
  });
  p.on("pageerror", (e) => errors.push(e.message));
  const cdp = await p.context().newCDPSession(p);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 2 });
  await cdp.send("Network.enable");
  await cdp.send("Network.emulateNetworkConditions", {
    offline: false,
    latency: 80,
    downloadThroughput: 1250000,
    uploadThroughput: 250000,
  });
  await p.addInitScript(
    ({ id, token }) => {
      Object.defineProperty(navigator, "webdriver", { get: () => false });
      localStorage.setItem("duelz-first-game:v1", "1");
      localStorage.setItem(
        "duelz-terms:v1",
        JSON.stringify({ version: 1, agreedAt: "2026-10-20T12:00:00.000Z" }),
      );
      localStorage.setItem(
        "sb-127-auth-token",
        JSON.stringify({
          access_token: token,
          token_type: "bearer",
          expires_in: 3600,
          expires_at: Math.floor(Date.now() / 1000) + 3600,
          refresh_token: "r-" + id,
          user: {
            id,
            aud: "authenticated",
            role: "authenticated",
            is_anonymous: true,
            app_metadata: {},
            user_metadata: {},
          },
        }),
      );
    },
    { id, token: userToken(id) },
  );
  await p.goto(stage.origin + "/duel/" + code, { waitUntil: "commit" });
  return p;
}

async function observe(page: Page) {
  return page.evaluate(
    () =>
      new Promise<Record<string, number>>((resolve) => {
        const marks: Record<string, number> = { startedAt: Date.now() };
        const start = performance.now();
        const visible = (s: string) => {
          const el = document.querySelector<HTMLElement>(s);
          return (
            el &&
            el.getClientRects().length &&
            getComputedStyle(el).visibility !== "hidden" &&
            Number(getComputedStyle(el).opacity) >= 0.99
          );
        };
        function sample() {
          const t = Math.round(performance.now() - start);
          const free = !visible("[data-moment]") && !visible("[data-round-end-box]");
          const answer =
            free &&
            visible(
              "[data-answer-reveal]:not([data-reveal-held]) :is(.answer-reveal-content, [data-reveal-picture])",
            ) &&
            visible("[data-reveal-card] > *, [data-reveal-picture] > *") &&
            !visible('[data-reveal-waiting], [data-race-lanes], [data-run-scene="pending"]');
          const overall = free && visible(".rsx") && !visible("[data-round-title]");
          if (document.querySelector("[data-reveal-card] > *, [data-reveal-picture] > *")) marks.populated ??= t;
          if (visible("[data-round-end-box]")) marks.lastBox = t;
          if (!marks.answer && visible("[data-moment]")) marks.lastMoment = t;
          if (visible("[data-race-lanes]")) marks.lanes ??= t;
          if (answer) marks.answer ??= t;
          else if (marks.answer) marks.answerMs ??= t - marks.answer;
          if (overall) marks.overall ??= t;
          else if (marks.overall) marks.overallMs ??= t - marks.overall;
          if (marks.overallMs || t > 85000) resolve(marks);
          else requestAnimationFrame(sample);
        }
        sample();
      }),
  );
}

async function run(size: number, index: number, fixture?: string) {
  const users = Array.from({ length: size }, () => crypto.randomUUID());
  const names = ["Ali", "Bo", "Mia", "Sam", "Pat", "Alex", "Ava", "Jo"];
  const errors: string[] = [];
  await sql`insert into auth.users ${sql(users.map((id) => ({ id, is_anonymous: true })))}`;
  const call = async (fn: keyof typeof duel, data: unknown, i = 0) => {
    const result = (await callServerFn(duel[fn] as never, data as never, userToken(users[i]!))) as
      { ok?: boolean; roomId: string; roomCode: string; message?: string } | undefined;
    if (result?.ok === false) throw Error(fn + " " + result.message);
    return result;
  };
  const { roomId, roomCode } = (await call("createRoomFn", { displayName: names[0] }))!;
  for (let i = 1; i < size; i++)
    await call("joinRoomFn", { roomCode, displayName: names[i], via: "code" }, i);
  await call("setRoomSettingsFn", { roomId, picks: ["number"], rounds: 4, scoring: "total" });
  const widths = process.env.ONE_SCREEN ? [index % 2 ? 390 : 375] : [390, 375];
  const pages = fixture
    ? []
    : await Promise.all(widths.map((w, i) => watcher(users[i]!, w, roomCode, errors)));
  try {
    await Promise.all(
      pages.map(async (p) => {
        await p.waitForSelector("[data-launch][data-done]", { state: "attached", timeout: 60000 });
        await p.waitForSelector("[data-lobby]", { timeout: 30000 });
      }),
    );
    const inPage = !fixture && !!process.env.IN_PAGE;
    const screens: { at: number; screen: string }[] = [];
    if (inPage) {
      await pages[0]!.exposeFunction("__rpReport", (line: string, at: number) => {
        const { screen } = JSON.parse(line);
        if (screen && screen !== screens.at(-1)?.screen) screens.push({ at, screen });
      });
      await Promise.all(pages.map((p) => p.evaluate(pageSampler)));
    }
    const network: { at: number; status: string }[] = [];
    for (const p of pages) {
      const receipt = (r: import("playwright").Request) => r.postData()?.includes('"stamp"') && r.postData()?.includes('"phase"');
      p.on("request", r => { if (receipt(r)) network.push({ at: Date.now(), status: "sent" }); });
      p.on("response", r => { if (receipt(r.request())) network.push({ at: Date.now(), status: String(r.status()) }); });
      p.on("requestfailed", r => { if (receipt(r)) network.push({ at: Date.now(), status: "failed" }); });
    }
    // Optional controls only. Delay the actual answer layer (not the
    // observer), or drop the first receipt after the browser sends it.
    if (process.env.LATE_FRAME)
      await pages[0]!.addStyleTag({ content: `
        @keyframes delayedAnswer { from { opacity: 0 } to { opacity: 1 } }
        [data-answer-reveal]:not([data-reveal-held]) .answer-reveal-content {
          animation: delayedAnswer 4500ms steps(1, end) both !important;
        }` });
    if (process.env.DROP_RECEIPT) {
      let dropped = false;
      await pages[0]!.route("**/*", route => {
        const data = route.request().postData();
        if (!dropped && data?.includes('"stamp"') && data.includes('"reveal"')) {
          dropped = true;
          return route.abort("failed");
        }
        return route.continue();
      });
    }
    const fromLobby = inPage ? Promise.all(pages.map(observe)) : null;
    await call("startRoomFn", { roomId });
    if (fixture) {
      // The same archive as retired-mid-play-check. Recreate the old room
      // on the isolated stage before either player opens it.
      const { runs } = await Bun.file("scripts/fixtures/replay-runs.json").json();
      const old = runs.filter((r: { type: string }) => r.type === fixture).at(-1).puzzle;
      const { pub, priv } = splitPuzzle(old);
      await sql`update public.duel_secrets set puzzles_public=jsonb_set(puzzles_public,'{0}',${sql.json(pub)}), puzzles_private=jsonb_set(puzzles_private,'{0}',${sql.json(priv)}) where duel_id=${roomId}`;
      await sql`update public.duels set round_order=jsonb_set(round_order,'{0}',${sql.json(fixture)}), phase='puzzle',phase_started_at=now(),round_started_at=now() where id=${roomId}`;
      const page = await watcher(users[0]!, index, roomCode, errors);
      try {
        await page.waitForSelector("[data-game-stage] canvas.puzzle-board", { timeout: 45000 });
        await page.waitForSelector("[data-launch][data-done]", {
          state: "attached",
          timeout: 45000,
        });
        const stats = await page.evaluate(async () => {
          const frames: number[] = [];
          const start = performance.now();
          while (performance.now() - start < 6250) {
            const at = await new Promise<number>((r) => requestAnimationFrame(r));
            if (at - start > 250 && document.querySelector("[data-game-stage] canvas.puzzle-board"))
              frames.push(at);
          }
          const gaps = frames
            .slice(1)
            .map((t, i) => t - frames[i]!)
            .sort((a, b) => a - b);
          return {
            n: gaps.length,
            mean: Math.round((10 * (frames.at(-1)! - frames[0]!)) / gaps.length) / 10,
            p95: Math.round(gaps[Math.floor(gaps.length * 0.95)]!),
            last: document.body.innerText.slice(0, 70),
          };
        });
        console.log(JSON.stringify({ game: fixture, width: index, ...stats, errors }));
      } finally {
        await page.close();
      }
      return;
    }
    const [d] =
      await sql`select puzzles_public,puzzles_private from public.duel_secrets where duel_id=${roomId}`;
    const puzzle = mergePuzzle(d!.puzzles_public[0], d!.puzzles_private[0]) as PuzzleData;
    // The local fixture skips title and instruction waiting only.
    await sql`update public.duels set phase='puzzle',phase_started_at=now(),round_started_at=now() where id=${roomId} and status='in_progress' and current_round=1`;

    await Promise.all(pages.map((p) => p.waitForSelector("[data-game-stage]", { timeout: 45000 })));
    // Let both players see a playable frame before submitting.
    await Promise.all(
      pages.map((p) =>
        p.evaluate(
          () =>
            new Promise<void>((done) =>
              requestAnimationFrame(() => requestAnimationFrame(() => done())),
            ),
        ),
      ),
    );
    const result = fromLobby ?? Promise.all(pages.map(observe));
    await Promise.all(
      users.map((_, i) => {
        const page = pages[i];
        if (page && inPage)
          return page.evaluate(
            (answer) => {
              const sampler = (window as unknown as { __rp: { submit(s: string): boolean } }).__rp;
              if (!sampler.submit(answer)) throw Error("game did not take submission");
            },
            planFor(puzzle, i + 1).answer,
          );
        return call(
          "submitAnswerFn",
          { roomId, roundNumber: 1, answer: planFor(puzzle, i + 1).answer, msRemaining: 0 },
          i,
        );
      }),
    );
    const phaseStarts: Record<string, number> = {};
    const receipts: Record<string, string> = {};
    const sent = new Set<string>();
    const start = Date.now();
    let step = 0;
    while (Date.now() - start < 80000) {
      const [r] =
        await sql`select phase,current_round,round_count,selected_categories,phase_started_at from public.duels where id=${roomId}`;
      if (!r || r.current_round > 1) break;
      const phase = r.phase;
      if (phase === "reveal" || phase === "standings") {
        phaseStarts[phase] = +r.phase_started_at;
        receipts[phase] =
          r.selected_categories.find((s: string) => s.startsWith("read:")) ?? "bound";
        const at =
          +r.phase_started_at +
          (phase === "reveal" ? settleMs(r as never, puzzle) + handMs(r as never) : 0);
        if (Date.now() >= at && !sent.has(phase)) {
          sent.add(phase);
          await Promise.all(
            users
              .slice(pages.length)
              .map((_, i) =>
                call(
                  "pageDrawnFn",
                  { roomId, roundNumber: 1, phase, stamp: r.phase_started_at.toISOString() },
                  i + pages.length,
                ),
              ),
          );
        }
      }
      if (phase === "puzzle" && Date.now() >= step) {
        step = Date.now() + 800;
        await call("advancePhaseFn", { roomId });
      }
      await Bun.sleep(140);
    }
    const [hero, second] = await result;
    console.log(
      JSON.stringify({
        size,
        index,
        widths,
        inPage,
        game: puzzle.type,
        hero,
        second,
        screens,
        finalText: !hero?.overallMs ? await pages[0]!.evaluate(() => document.body.innerText.slice(0, 400)) : undefined,
        network,
        phaseStarts,
        receipts,
        errors,
      }),
    );
  } finally {
    await Promise.all(pages.map((p) => p.close()));
  }
}
try {
  if (process.argv[3] === "retired") {
    for (const width of [390, 375])
      for (const game of ["stampede", "freekick"]) {
        try {
          await run(2, width, game);
        } catch (e) {
          console.error(width, game, String(e));
        }
      }
  } else
    for (let i = 1; i <= Number(process.argv[3] ?? 10); i++)
      for (const n of process.argv[4] ? [Number(process.argv[4])] : [2, 4, 8]) {
        try {
          await run(n, i);
        } catch (e) {
          console.error(n, i, String(e));
        }
      }
} finally {
  await browser.close();
  await sql.end();
}
