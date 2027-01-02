/**
 * Runs inside each followed page: ten times a second it works out which screen is up and reports every change. It only
 * reads the page; the one thing it holds is the live round's props (found on the mounted stage's React node), so the
 * runner can compare the puzzle each phone was really given and hand in an answer the way the game's own button does.
 */
export function pageSampler(): void {
  type Any = Record<string, any>;
  const w = window as unknown as Any;
  if (w.__rp) return;
  const stageProps = (): Any | null => {
    const stage = document.querySelector("[data-game-stage]");
    if (!stage) return null;
    for (const el of [stage, ...Array.from(stage.querySelectorAll("*")).slice(0, 12)]) {
      const key = Object.keys(el).find((k) => k.startsWith("__reactFiber"));
      for (let f = key ? (el as unknown as Any)[key] : null, n = 0; f && n < 60; f = f.return, n++) {
        const p = f.memoizedProps as Any | null;
        if (p && typeof p.onSubmit === "function" && p.puzzle && p.stateKey !== undefined) return p;
      }
    }
    return null;
  };
  const hash = (s: string) => {
    let h = 5381;
    for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0;
    return h.toString(16);
  };
  const stable = (v: any): any =>
    Array.isArray(v) ? v.map(stable) : v && typeof v === "object" ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, stable(v[k])])) : v;
  const seen = (sel: string): HTMLElement | null => {
    for (const el of Array.from(document.querySelectorAll<HTMLElement>(sel))) if (el.getClientRects().length) return el;
    return null;
  };
  const text = (sel: string) => (seen(sel)?.innerText ?? "").replace(/\s+/g, " ").trim();
  const screen = (): string => {
    if (seen("[data-tv-screen]")) return `tv:${seen("[data-tv-screen]")!.dataset["tvShow"] ?? ""}`;
    if (seen("[data-results-head]") && seen("[data-podium-place], [data-podium]")) return "podium";
    if (seen("[data-podium]") || seen("[data-podium-step]")) return "podium";
    if (seen(".winner-reveal-text")) return "winner reveal";
    if (seen("[data-round-end-box]")) return "box";
    if (seen("[data-live-standings]")) return "live standings";
    if (seen("[data-answer-reveal]")) return "reveal";
    if (seen("[data-scores-in]")) return "scores are in";
    if (seen("[data-round-title]")) return "round results";
    if (seen(".rsx")) return "standings";
    if (seen("[data-intro-stage]")) return "intro";
    if (seen("[data-game-stage]")) return "game";
    if (seen(".duel-lineup")) return "prepare";
    if (seen("[data-round-title-motif]")) return "round title";
    if (seen("[data-lobby-grid]")) return "lobby";
    if (seen("#link-name")) return "join form";
    return `other: ${(document.body?.innerText ?? "").replace(/\s+/g, " ").trim().slice(0, 90)}`;
  };
  const read = (): Any => {
    const name = screen();
    const out: Any = { screen: name };
    if (w.__rpPace) {
      const moment = seen("[data-moment]")?.dataset["moment"];
      if (moment) out.moment = moment;
      if (seen("[data-race-lanes]")) out.lanes = true;
      if (name === "reveal" && !out.lanes) {
        const card = seen("[data-reveal-card]");
        const content = seen(".answer-reveal-content");
        if (card?.childElementCount && !card.querySelector("[data-reveal-waiting]") &&
            content && Number(getComputedStyle(content).opacity) >= 0.99 && !seen("[data-reveal-held]") && !moment) out.readable = true;
      }
      const digit = seen(".intro-countdown-number")?.textContent;
      if (digit) out.digit = digit;
    }
    const stage = seen("[data-game-stage]");
    if (stage) {
      out.held = stage.hasAttribute("data-board-held") ? stage.getAttribute("data-board-held") || "yes" : undefined;
      const p = stageProps();
      if (p) {
        out.game = p.puzzle.type;
        out.key = p.stateKey;
        out.locked = !!p.locked;
        const k = `${p.stateKey}`;
        if (w.__rp.hashOf !== k) {
          w.__rp.hashOf = k;
          w.__rp.hash = hash(JSON.stringify(stable(p.puzzle)));
          w.__rp.puzzle = p.puzzle;
        }
        out.hash = w.__rp.hash;
      }
    }
    const box = seen("[data-round-end-box]");
    if (box) Object.assign(out, { stage: box.dataset["stage"], outcome: box.dataset["outcome"] });
    const score = seen("[data-reveal-score]");
    if (score) out.score = score.dataset["revealScore"];
    if (seen("[data-tv-screen]")) out.phase = seen("[data-tv-screen]")!.dataset["tvScreen"];
    const spot = document.body?.innerText.match(/round (\d+)/i);
    if (spot) out.round = Number(spot[1]);
    return out;
  };
  w.__rp = {
    props: stageProps,
    read,
    text,
    submit: (answer: string) => {
      const p = stageProps();
      if (!p || p.locked) return false;
      p.onSubmit(answer);
      return true;
    },
    draft: (answer: string) => {
      const p = stageProps();
      if (!p || p.locked || !p.onDraftAnswer) return false;
      p.onDraftAnswer(answer);
      return true;
    },
  };
  let last = "";
  setInterval(() => {
    let now: Any;
    try {
      now = read();
    } catch (e) {
      now = { screen: `sampler: ${String(e).slice(0, 80)}` };
    }
    const line = JSON.stringify(now);
    if (line === last) return;
    last = line;
    w.__rpReport?.(line, Date.now());
  }, 100);
}
