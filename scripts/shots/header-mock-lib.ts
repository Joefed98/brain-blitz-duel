/**
 * The header line mock, third round (stage 2a, 30 Nov 2026; a design tool, nothing here ships). `applyMock(page, cfg)` rewrites the live
 * round's header in the page the way Joe's review says: the game name a quiet label at the top left (a 14 px motif and 13 px regular
 * muted text, one line, "…" if too long), the race strip on the row under it, as wide as the free space allows and the same width in every
 * state; the score big and gold on the right with its fine line; the charge bar along the bottom; the category stripe at the left.
 * Overcharge sits in the score's sub-line, FINAL ROUND ahead of the strip. Version A keeps the header at 60 px; version B shortens it
 * to `height` px and gives the height to the board.
 */
import type { Page } from "playwright";

export type Kind = "room-arcade" | "room-puzzle" | "practice-arcade" | "practice-puzzle" | "daily-arcade" | "daily-puzzle";
export interface MockCfg {
  game: string;
  kind: Kind;
  layout: "A" | "B";
  /** Version B's header height. */
  height?: number;
  players?: number;
  me?: number;
  overcharge?: boolean;
  final?: boolean;
  best?: number | null;
  timer?: "bar" | "ring" | "chip";
  theme: "dark" | "light";
}

const CSS = `
.mock-hide { visibility: hidden !important; }
.game-frame-titles::before { display: none !important; }
.mock-stripe { position: absolute; left: 10px; width: 3px; height: 26px; border-radius: 2px; background: var(--category-accent); }
.mock-label { position: absolute; left: 16px; display: flex; align-items: center; gap: 6px; height: 16px; min-width: 0; }
.mock-motif { width: 14px; height: 14px; flex: none; border-radius: 3px; object-fit: cover; box-shadow: 0 0 0 1px var(--jz-line); }
.mock-name { font: 400 13px/16px var(--jz-font); color: var(--jz-text-3); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; min-width: 0; }
.mock-sub { color: var(--jz-gold); font-size: 11px; font-weight: 600; line-height: 12px; white-space: nowrap; margin-top: 2px; }
.mock-final-label { color: var(--jz-gold); font-size: 9.6px; font-weight: 700; letter-spacing: 0.1em; line-height: 18px; white-space: nowrap; flex: none; }
.mock-final-line { box-shadow: 0 1px 0 var(--jz-gold); }
.mock-glow .game-frame-score-line { box-shadow: 0 0 6px 1px var(--jz-gold); }
.mock-glow .game-frame-score-line-fill { filter: brightness(1.35); }
.mock-tick { position: absolute; top: -3px; width: 2px; height: 8px; margin-left: -1px; border-radius: 1px; background: var(--jz-cyan); }
.mock-best-text { color: var(--jz-text-3); font-size: 12px; font-weight: 500; line-height: 14px; }
.mock-row2 { position: absolute; z-index: 2; display: flex; align-items: center; gap: 8px; height: 18px; left: 16px; }
.mock-row2 .race-strip { position: static; flex: 1 1 auto; min-width: 0; height: 18px; padding: 0; gap: 4px; }
.mock-row2 .race-strip-flag { height: 18px; width: 14px; }
.game-timer[data-timer-look="ring"] { width: 28px; height: 28px; }
.game-timer[data-timer-look="ring"] .game-timer-ring { width: 28px; height: 28px; }
.game-timer[data-timer-look="chip"] { width: 44px; height: 8px; }
.mock-b .game-frame-score-value { line-height: 24px !important; }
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
      const region = q("[data-game-region]")!;
      const right = q(".game-frame-right")!;
      const w = window.innerWidth;
      const arcade = cfg.kind.endsWith("arcade");
      const room = cfg.kind.startsWith("room");
      const practice = cfg.kind.startsWith("practice");
      const B = cfg.layout === "B";
      const H = B ? (cfg.height ?? 50) : 60;
      const regionBefore = JSON.stringify(region.getBoundingClientRect());
      const arena = (document.querySelector("[data-arena-slot] > [data-game-arena]") ?? document.querySelector("[data-game-arena]")) as HTMLElement | null;
      const arenaBefore = box(arena);
      const gameName = q(".game-frame-name")!.textContent ?? "";

      // Dropped: the player card, the context line, the slot; the old left cell stays only to hold the grid.
      for (const sel of ["[data-frame-me]", "[data-frame-opponent]", "[data-frame-slot]"]) q(sel)?.setAttribute("style", "display:none");
      q(".game-frame-left")?.classList.add("mock-hide");
      header.style.position = "relative";
      if (B) {
        header.classList.add("mock-b");
        header.style.setProperty("height", `${H}px`, "important");
        right.style.setProperty("align-self", "start", "important");
        right.style.setProperty("margin-top", "1px");
      }
      q(".game-timer-bar-fill")?.setAttribute("style", "transform: scaleX(0.72)");

      // The score bug.
      const score = q(".game-frame-score")!;
      if (arcade) {
        const v = score.querySelector(".game-frame-score-value");
        if (v) v.textContent = "86";
        const f = score.querySelector<HTMLElement>(".game-frame-score-line-fill");
        if (f) f.style.transform = "scaleX(0.43)";
        score.removeAttribute("data-score-empty");
      } else {
        score.removeAttribute("data-score-empty");
        score.innerHTML = room ? '<span class="mock-best-text">2nd</span>' : practice && cfg.best != null ? '<span class="mock-best-text">Best ' + cfg.best + "</span>" : "";
      }
      if (practice && arcade && cfg.best != null) {
        const line = score.querySelector<HTMLElement>(".game-frame-score-line")!;
        line.style.position = "relative";
        const tick = document.createElement("span");
        tick.className = "mock-tick";
        tick.setAttribute("data-mock-tick", "");
        tick.style.left = `${(cfg.best / 200) * 100}%`;
        line.appendChild(tick);
      }
      // Width of the widest score block (Overcharge's sub-line): the strip is that far from the score in every state, so it never jumps.
      const rightEdge = (() => { const r = box(score)!; return r[0]! + r[2]!; })();
      const probe = document.createElement("span");
      probe.className = "mock-sub";
      probe.style.cssText = "position:absolute;visibility:hidden";
      probe.textContent = "Double points · 6s";
      document.body.appendChild(probe);
      const subW = probe.getBoundingClientRect().width;
      probe.remove();
      const scoreLeftMax = rightEdge - Math.max(subW, 58);
      if (cfg.overcharge) {
        score.classList.add("mock-glow");
        const sub = document.createElement("span");
        sub.className = "mock-sub";
        sub.textContent = "Double points · 6s";
        score.appendChild(sub);
      }
      if (cfg.final) header.classList.add("mock-final-line");

      // The quiet label, the strip row and the category stripe.
      const labelTop = B ? 3 : 9;
      const rowTop = labelTop + (B ? 18 : 19);
      const label = document.createElement("div");
      label.className = "mock-label";
      label.style.top = `${labelTop}px`;
      const img = document.createElement("img");
      img.className = "mock-motif";
      img.alt = "";
      img.src = `/tiles/${cfg.game}.webp`;
      const name = document.createElement("span");
      name.className = "mock-name";
      name.textContent = gameName;
      label.appendChild(img);
      label.appendChild(name);
      header.appendChild(label);
      const timerEl = q(".game-timer");
      const look = timerEl?.getAttribute("data-timer-look") ?? "bar";
      let rowW = Math.floor(scoreLeftMax - 8 - 16);
      if (look !== "bar" && timerEl) rowW = Math.min(rowW, Math.floor(timerEl.getBoundingClientRect().left - 8 - 16));
      label.style.maxWidth = `${Math.floor(scoreLeftMax - 8 - 16)}px`;
      const stripe = document.createElement("span");
      stripe.className = "mock-stripe";
      const blockBottom = room && arcade ? rowTop + 18 : labelTop + 16;
      stripe.style.top = `${Math.round(((labelTop + blockBottom) / 2) - 13)}px`;
      header.appendChild(stripe);

      let stripBox: number[] | null = null;
      let labelBox: number[] | null = null;
      let finalW = 0;
      if (room && arcade) {
        const holder = document.createElement("div");
        holder.className = "mock-row2";
        holder.style.top = `${rowTop}px`;
        holder.style.width = `${rowW}px`;
        holder.setAttribute("data-row-width", String(rowW));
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
        for (let i = 0; i < n; i++) racers.push({ p: n === 1 ? 0.5 : 0.88 - (i * 0.76) / (n - 1) + ((i * 7) % 5) * 0.003, c: colours[i % colours.length]!, me: i === meIdx });
        if (cfg.final) racers = racers.filter((r) => r.me);
        const strip = document.createElement("div");
        strip.className = "race-strip";
        strip.setAttribute("data-mock-strip", "");
        if (n > 8 && !cfg.final) {
          strip.style.setProperty("--race-dot", "8px");
          strip.style.setProperty("--race-me", "13px");
        }
        strip.innerHTML =
          '<span aria-hidden="true" class="race-strip-track">' +
          racers.map((r) => `<span class="race-strip-dot" ${r.me ? "data-me" : ""} style="--racer-at:${r.p};--racer-colour:${r.c}"></span>`).join("") +
          '</span><svg aria-hidden="true" class="race-strip-flag" viewBox="0 0 16 22"><rect class="race-flag-pole" x="1" y="2" width="1.6" height="19"/><rect class="race-flag-dark" x="3" y="2" width="5" height="4.5"/><rect class="race-flag-light" x="8" y="2" width="5" height="4.5"/><rect class="race-flag-light" x="3" y="6.5" width="5" height="4.5"/><rect class="race-flag-dark" x="8" y="6.5" width="5" height="4.5"/><rect class="race-flag-dark" x="3" y="11" width="5" height="4.5"/><rect class="race-flag-light" x="8" y="11" width="5" height="4.5"/></svg>';
        holder.appendChild(strip);
        header.appendChild(holder);
        stripBox = box(strip);
        labelBox = box(holder.querySelector(".mock-final-label"));
        finalW = labelBox ? labelBox[2]! : 0;
      }
      const rects = (a: number[] | null, b: number[] | null) => Boolean(a && b && a[0]! < b[0]! + b[2]! - 0.5 && b[0]! < a[0]! + a[2]! - 0.5 && a[1]! < b[1]! + b[3]! - 0.5 && b[1]! < a[1]! + a[3]! - 0.5);
      const sub = q(".mock-sub", score);
      const num = q(".game-frame-score-value");
      const menu = q(".game-menu-button");
      const bar = q(".game-timer-bar");
      const scoreBox = box(score);
      const barBox = box(bar);
      const labelEl = box(label);
      const nameEl = name;
      const cut = [sub, num, q(".mock-best-text")].filter((e): e is HTMLElement => Boolean(e)).filter((e) => e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1).map((e) => e.className);
      const stripRow = box(q(".mock-row2"));
      const hh = header.getBoundingClientRect().height;
      return {
        headerH: Math.round(hh * 10) / 10,
        regionMoved: JSON.stringify(region.getBoundingClientRect()) !== regionBefore,
        arenaBefore,
        arenaAfter: box(arena),
        rowWidth: rowW,
        stripWidth: stripBox ? stripBox[2] : null,
        finalLabelWidth: finalW,
        nameTruncated: nameEl.scrollWidth > nameEl.clientWidth + 1,
        nameFontPx: parseFloat(getComputedStyle(nameEl).fontSize),
        nameWeight: getComputedStyle(nameEl).fontWeight,
        label: labelEl,
        strip: stripBox,
        stripRow,
        score: scoreBox,
        sub: box(sub),
        menu: box(menu),
        bar: barBox,
        stripe: box(stripe),
        timerLook: look,
        stripHitsScore: rects(stripRow, scoreBox),
        labelHitsScore: rects(labelEl, scoreBox),
        labelHitsStrip: rects(labelEl, stripRow),
        scoreHitsBar: Boolean(scoreBox && barBox && scoreBox[1]! + scoreBox[3]! > barBox[1]! + 0.5),
        stripHitsBar: Boolean(stripRow && barBox && stripRow[1]! + stripRow[3]! > barBox[1]! + 0.5),
        scoreAboveTop: Boolean(scoreBox && scoreBox[1]! < 1.5),
        menuInHeader: Boolean(box(menu) && box(menu)![1]! >= -0.5 && box(menu)![1]! + box(menu)![3]! <= hh + 0.5),
        menuTap: box(menu) ? [box(menu)![2], box(menu)![3]] : null,
        cut,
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
  await page.waitForTimeout(Number(process.env["OPEN_WAIT_MS"] ?? 2800));
  return true;
}
