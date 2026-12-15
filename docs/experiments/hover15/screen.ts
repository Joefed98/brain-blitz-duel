// This file is bundled only by play.mjs, outside the application.
import {
  hoverGameFor,
  hoverCheckpoint,
  HOVER_CHECKPOINT_INTERVAL,
} from "../../../src/lib/arcade/hover";
import { hoverArtGame } from "../../../src/lib/arcade/hover.renderer";
import { retroFinishHoldMs } from "../../../src/lib/arcade/retroFx.renderer";
import { encodeHoverRun } from "../../../src/lib/duel/hover";
import type { Difficulty } from "./trials";

const canvas = document.querySelector("canvas")!,
  ctx = canvas.getContext("2d")!;
const dialog = document.querySelector("dialog")!,
  button = document.querySelector("button")!;
const select = (id: string) => document.querySelector<HTMLSelectElement>("#" + id)!;
const level = select("level"),
  mode = select("mode"),
  course = select("course");
const text = (id: string, message: string) => (document.getElementById(id)!.textContent = message);
dialog.showModal();
dialog.oncancel = (e) => e.preventDefault();
const menu: { level: Difficulty; mode: string; seeds: number[] }[] = await (
  await fetch("/menu")
).json();
const list = () =>
  menu.find((row) => row.level === level.value.toLowerCase() && row.mode === mode.value)!;
const update = () => {
  const { seeds } = list();
  course.replaceChildren(
    ...seeds.map((s, i) => new Option("Course " + (i + 1) + "   ·   " + s, String(i))),
  );
};
level.onchange = mode.onchange = update;
update();
await document.fonts.load('12px "Press Start 2P"');
button.disabled = false;
let playing = false,
  queued = false;
canvas.onpointerdown = (e) => {
  e.preventDefault();
  if (playing) queued = true;
};
window.onkeydown = (e) => {
  if (playing && e.code === "Space" && !e.repeat) {
    e.preventDefault();
    queued = true;
  }
};
button.onclick = () => {
  dialog.close();
  const { level, mode, seeds } = list();
  const index = course.selectedIndex,
    seed = seeds[index]!,
    game = hoverGameFor(15, level);
  const inputs: number[] = [],
    checkpoints: ReturnType<typeof hoverCheckpoint>[] = [];
  let state = game.init(seed),
    end = Infinity;
  const start = performance.now();
  playing = true;
  queued = false;
  function frame(now: number) {
    const target = Math.min(game.runTicks, Math.floor((now - start) * 0.06));
    while (state.tick < target && !game.isOver(state)) {
      if (queued) inputs.push(state.tick + 1);
      state = game.step(state, queued);
      queued = false;
      if (state.tick % HOVER_CHECKPOINT_INTERVAL === 0) checkpoints.push(hoverCheckpoint(state));
    }
    const width = canvas.clientWidth,
      height = canvas.clientHeight;
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    hoverArtGame.draw(ctx, state, { width, height });
    text("time", Math.ceil((game.runTicks - state.tick) / 60) + " s");
    text("score", String(game.score(state)));
    if (game.isOver(state) && playing) {
      playing = false;
      end = now + retroFinishHoldMs("hover");
    }
    if (now < end) {
      requestAnimationFrame(frame);
      return;
    }
    const raw = encodeHoverRun({
      seed,
      inputs,
      claimedScore: game.score(state),
      checkpoints,
      endTick: state.tick,
    });
    fetch("/grade", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ level, mode, index, raw }),
    })
      .then((r) => {
        if (!r.ok) throw Error();
        return r.json();
      })
      .then((r) =>
        text(
          "summary",
          `${r.alive ? "Survived" : "Crashed"} at ${r.seconds} s · ${r.sum}/200. Progress ${r.earned}, late barriers ${r.late}, finish ${r.finish}. The same inputs scored ${r.previous} on revision 14.`,
        ),
      )
      .catch(() => text("summary", "This flight could not be verified."))
      .finally(() => {
        button.textContent = "Fly again";
        dialog.showModal();
      });
  }
  requestAnimationFrame(frame);
};
