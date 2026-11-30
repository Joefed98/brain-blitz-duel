/**
 * The header line mock (stage 2a, 30 Nov 2026; a design tool, nothing here ships). `applyMock(page, cfg)` rewrites the live round's header
 * in the page the way Joe's brief says: the game name with its small motif icon, the score bug, the charge bar, the race strip in the
 * header line (157 px at 375, 172 px at 390, 18 px tall), Overcharge in the score's sub-line, FINAL ROUND with its fine gold line, the
 * cyan best tick in practice; no player card, no level mark, no "Round n of n". It returns every measurement the rules ask for.
 */
import type { Page } from "playwright";

export type Kind = "room-arcade" | "room-puzzle" | "practice-arcade" | "practice-puzzle" | "daily-arcade" | "daily-puzzle";
export interface MockCfg {
  game: string;
  kind: Kind;
  /** Players on the race strip (rooms, arcade). */
  players?: number;
  /** This player's place among them, 0 = first. */
  me?: number;
  overcharge?: boolean;
  final?: boolean;
  /** Practice: the best on this game (of 200), or null for none yet. */
  best?: number | null;
  /** Practice puzzle: show the best as text instead of the tick. */
  bestText?: boolean;
  /** The timer look (the setting); Ring and Chip are drawn smaller and quieter in the slim header. */
  timer?: "bar" | "ring" | "chip";
  theme: "dark" | "light";
}

const CSS = `
.mock-namerow { display: flex; align-items: center; gap: 6px; min-width: 0; width: 100%; }
.mock-motif { width: 18px; height: 18px; flex: none; border-radius: 4px; object-fit: cover; box-shadow: 0 0 0 1px var(--jz-line); }
.mock-namerow .game-frame-name { flex: 1 1 auto; min-width: 0; width: auto; }
.mock-sub { color: var(--jz-gold); font-size: 11px; font-weight: 600; line-height: 12px; white-space: nowrap; margin-top: 2px; }
.mock-final-label { color: var(--jz-gold); font-size: 9.6px; font-weight: 700; letter-spacing: 0.1em; line-height: 18px; white-space: nowrap; flex: none; }
.mock-final-line { box-shadow: 0 1px 0 var(--jz-gold); }
.mock-glow .game-frame-score-line { box-shadow: 0 0 6px 1px var(--jz-gold); }
.mock-glow .game-frame-score-line-fill { filter: brightness(1.35); }
.mock-tick { position: absolute; top: -3px; width: 2px; height: 8px; margin-left: -1px; border-radius: 1px; background: var(--jz-cyan); }
.game-timer[data-timer-look="ring"] { width: 28px; height: 28px; }
.game-timer[data-timer-look="ring"] .game-timer-ring { width: 28px; height: 28px; }
.game-timer[data-timer-look="chip"] { width: 44px; height: 14px; }
.mock-best-text { color: var(--jz-text-3); font-size: 12px; font-weight: 500; line-height: 14px; }
.mock-row2 { position: absolute; z-index: 2; display: flex; align-items: center; gap: 8px; height: 18px; }
.mock-row2 .race-strip { position: static; flex: 1 1 auto; min-width: 0; height: 18px; padding: 0; gap: 4px; }
.mock-row2 .race-strip-flag { height: 18px; width: 14px; }
`;

export async function applyMock(page: Page, cfg: MockCfg) {
  return page.evaluate(
    ([c, css]) => {
      const cfg = c as unknown as MockCfg;
      document.documentElement.setAttribute("data-theme", cfg.theme);
      const style = document.createElement("style");
      style.textContent = css as string;
      document.head.appendChild(style);
      const q = <T extends HTMLElement>(sel: string, root: ParentNode = document) => root.querySelector(sel) as T | null;
      const box = (el: Element | null) => (el ? ((r) => [Math.round(r.x * 10) / 10, Math.round(r.y * 10) / 10, Math.round(r.width * 10) / 10, Math.round(r.height * 10) / 10])(el.getBoundingClientRect()) : null);
      const header = q(".game-frame-header")!;
      const left = q(".game-frame-left")!;
      const titles = q(".game-frame-titles")!;
      const name = q(".game-frame-name")!;
      const right = q(".game-frame-right")!;
      const region = q("[data-game-region]")!;
      const w = window.innerWidth;
      const arcade = cfg.kind.endsWith("arcade");
      const room = cfg.kind.startsWith("room");
      const practice = cfg.kind.startsWith("practice");
      const regionBefore = JSON.stringify(region.getBoundingClientRect());
      const arena = (document.querySelector("[data-arena-slot] > [data-game-arena]") ?? document.querySelector("[data-game-arena]")) as HTMLElement | null;
      const arenaBefore = box(arena);

      // Dropped: the player card, the difficulty mark, the category dot and "Round n of n" (the whole context line).
      for (const sel of ["[data-frame-me]", "[data-frame-opponent]", "[data-frame-slot]"]) q(sel)?.setAttribute("style", "display:none");
      // The old context line keeps its 16 px (hidden), so the name stays where it is and the strip takes that row.
      q(".game-frame-context")?.setAttribute("style", "visibility:hidden");
      // The timer is the five-colour charge bar, held still for the shot.
      q(".game-timer-bar-fill")?.setAttribute("style", "transform: scaleX(0.72)");

      // The name with its small motif icon; the name shrinks to fit as FrameName does (19px down to 13px, then two lines).
      const row = document.createElement("span");
      row.className = "mock-namerow";
      const img = document.createElement("img");
      img.className = "mock-motif";
      img.alt = "";
      img.src = `/tiles/${cfg.game}.webp`;
      titles.insertBefore(row, name);
      row.appendChild(img);
      row.appendChild(name);
      // FrameName's rule: 19px down to 13px on one line; a name that still doesn't fit takes two 14px lines; if two lines don't fit
      // either, the motif icon steps aside for that name (the name is never cut).
      const wasLong = name.hasAttribute("data-long");
      let size = 19;
      if (!wasLong) {
        name.style.fontSize = `${size}px`;
        while (name.scrollWidth > name.clientWidth + 1 && size > 13) {
          size -= 0.5;
          name.style.fontSize = `${size}px`;
        }
      }
      let twoLines = wasLong;
      if (!wasLong && name.scrollWidth > name.clientWidth + 1) {
        twoLines = true;
        name.setAttribute("data-long", "");
      }
      let iconKept = true;
      if (twoLines) {
        name.style.fontSize = "14px";
        name.style.lineHeight = "16px";
        if (name.scrollHeight > name.clientHeight + 1 || name.scrollWidth > name.clientWidth + 1) {
          img.style.display = "none";
          iconKept = false;
        }
      }

      // The score bug.
      const score = q(".game-frame-score")!;
      const fillOf = () => score.querySelector<HTMLElement>(".game-frame-score-line-fill");
      if (arcade) {
        const v = score.querySelector(".game-frame-score-value");
        if (v) v.textContent = "86";
        const f = fillOf();
        if (f) f.style.transform = "scaleX(0.43)";
        score.removeAttribute("data-score-empty");
      } else {
        score.removeAttribute("data-score-empty");
        score.innerHTML = room ? '<span class="mock-best-text">2nd</span>' : "";
      }
      const lineEl = () => score.querySelector<HTMLElement>(".game-frame-score-line");
      const tickAt = (best: number) => {
        let line = lineEl();
        if (!line) {
          score.innerHTML = '<span aria-hidden="true" class="game-frame-score-line" style="display:block"><span class="game-frame-score-line-fill" style="transform:scaleX(0)"></span></span>';
          score.setAttribute("style", "justify-content:center");
          line = lineEl()!;
        }
        line.style.position = "relative";
        const tick = document.createElement("span");
        tick.className = "mock-tick";
        tick.setAttribute("data-mock-tick", "");
        tick.style.left = `${(best / 200) * 100}%`;
        line.appendChild(tick);
      };
      if (practice && cfg.best != null) {
        if (cfg.bestText) {
          score.innerHTML = '<span class="mock-best-text">Best ' + cfg.best + "</span>";
        } else tickAt(cfg.best);
      }
      if (cfg.overcharge) {
        score.classList.add("mock-glow");
        const sub = document.createElement("span");
        sub.className = "mock-sub";
        sub.textContent = "Double points · 6s";
        score.appendChild(sub);
      }
      if (cfg.final) header.classList.add("mock-final-line");

      // The race strip, in the header line (rooms, arcade), with FINAL ROUND ahead of it in the final round.
      let stripBox: number[] | null = null;
      let labelBox: number[] | null = null;
      const timerEl = q(".game-timer");
      const look = timerEl?.getAttribute("data-timer-look") ?? "bar";
      let stripW = w <= 380 ? 157 : 172;
      if (look !== "bar" && timerEl) stripW = Math.min(stripW, Math.floor(timerEl.getBoundingClientRect().left - 8 - titles.getBoundingClientRect().left));
      if (room && arcade) {
        const holder = document.createElement("div");
        holder.className = "mock-row2";
        const leftR = left.getBoundingClientRect();
        const titlesR = titles.getBoundingClientRect();
        holder.style.left = `${titlesR.left - leftR.left}px`;
        holder.style.top = `${titlesR.top - leftR.top + 24}px`;
        holder.style.width = `${stripW}px`;
        holder.setAttribute("data-row-width", String(stripW));
        if (cfg.final) {
          const lab = document.createElement("span");
          lab.className = "mock-final-label";
          lab.textContent = "FINAL ROUND";
          holder.appendChild(lab);
        }
        const colours = ["#DFD855", "#E3945F", "#8A65F0", "#77C1DD", "#D45389", "#76F4F4", "#ED3920", "#8D97F4", "#4CC24A", "#F0A3C8", "#C8B66E", "#9AD1A0", "#E58FE0", "#6EA8E8", "#D9A06B", "#B0B8E8"];
        const n = cfg.players ?? 6;
        const meIdx = cfg.me ?? 2;
        let racers: { p: number; c: string; me: boolean }[] = [];
        {
          for (let i = 0; i < n; i++) racers.push({ p: n === 1 ? 0.5 : 0.82 - (i * 0.66) / (n - 1) + ((i * 7) % 5) * 0.004, c: colours[i % colours.length]!, me: i === meIdx });
          if (cfg.final) racers = racers.filter((r) => r.me);
        }
        const strip = document.createElement("div");
        strip.className = "race-strip";
        strip.setAttribute("data-mock-strip", "");
        if (n > 8 && !cfg.final) {
          strip.style.setProperty("--race-dot", "7px");
          strip.style.setProperty("--race-me", "12px");
        }
        strip.innerHTML =
          '<span aria-hidden="true" class="race-strip-track">' +
          racers.map((r) => `<span class="race-strip-dot" ${r.me ? "data-me" : ""} style="--racer-at:${r.p};--racer-colour:${r.c}"></span>`).join("") +
          '</span><svg aria-hidden="true" class="race-strip-flag" viewBox="0 0 16 22"><rect class="race-flag-pole" x="1" y="2" width="1.6" height="19"/><rect class="race-flag-dark" x="3" y="2" width="5" height="4.5"/><rect class="race-flag-light" x="8" y="2" width="5" height="4.5"/><rect class="race-flag-light" x="3" y="6.5" width="5" height="4.5"/><rect class="race-flag-dark" x="8" y="6.5" width="5" height="4.5"/><rect class="race-flag-dark" x="3" y="11" width="5" height="4.5"/><rect class="race-flag-light" x="8" y="11" width="5" height="4.5"/></svg>';
        holder.appendChild(strip);
        left.appendChild(holder);
        stripBox = box(strip);
        labelBox = box(holder.querySelector(".mock-final-label"));
        // The whole row (label + strip) is the 157 / 172 px the brief gives; report the strip itself.
      }
      const rects = (a: number[] | null, b: number[] | null) => Boolean(a && b && a[0]! < b[0]! + b[2]! - 0.5 && b[0]! < a[0]! + a[2]! - 0.5 && a[1]! < b[1]! + b[3]! - 0.5 && b[1]! < a[1]! + a[3]! - 0.5);
      const sub = q(".mock-sub");
      const num = q(".game-frame-score-value");
      const menu = q(".game-menu-button");
      const bar = q(".game-timer-bar");
      const cut = [name, sub, num, q(".mock-best-text")].filter((e): e is HTMLElement => Boolean(e)).filter((e) => e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1).map((e) => e.className);
      const scoreBox = box(score);
      const barBox = box(bar);
      return {
        headerH: Math.round(header.getBoundingClientRect().height * 10) / 10,
        regionMoved: JSON.stringify(region.getBoundingClientRect()) !== regionBefore,
        arenaBefore,
        arenaAfter: box(arena),
        name: box(name),
        nameSize: twoLines ? "two lines" : size,
        iconKept,
        nameCutV: name.scrollHeight > name.clientHeight + 1,
        strip: stripBox,
        label: labelBox,
        score: scoreBox,
        sub: box(sub),
        menu: box(menu),
        bar: barBox,
        stripHitsScore: rects(stripBox, scoreBox),
        labelHitsScore: rects(labelBox, scoreBox),
        scoreHitsBar: Boolean(scoreBox && barBox && scoreBox[1]! + scoreBox[3]! > barBox[1]! + 0.5),
        stripHitsBar: Boolean(stripBox && barBox && stripBox[1]! + stripBox[3]! > barBox[1]! + 0.5),
        nameHitsStrip: rects(box(row), stripBox),
        rowWidth: stripW,
        timerLook: look,
        timerBox: box(timerEl),
        subHitsStrip: rects(box(sub), stripBox),
        cut,
        leftCell: box(left),
        rightCell: box(right),
      };
    },
    [cfg, CSS] as const,
  );
}

export async function openGame(page: Page, origin: string, game: string): Promise<boolean> {
  await page.goto(`${origin}/practice?game=${game}`, { waitUntil: "domcontentloaded" });
  const ready = page.getByRole("button", { name: /^Ready/ }).first();
  try {
    await ready.waitFor({ timeout: 90_000 });
  } catch {
    return false;
  }
  await ready.click();
  try {
    await page.locator("[data-game-region]").first().waitFor({ timeout: 30_000 });
  } catch {
    return false;
  }
  await page.waitForTimeout(2800);
  return true;
}
