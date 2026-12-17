# Puzzle integration checks

[Implementation plan](PLAN.md) · [Check index](CHECKS.md)

The current main branch and #729 differ. Both are quoted where their checks diverge. Branch source links use immutable revisions.

## scripts/phone-gap-check.ts · 546142874

On main, keep the board inside the play region and the existing phone panel clear of its controls.

[L231–276](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/phone-gap-check.ts#L231-L276)

````tsx
        }
        const s = await page.evaluate(probe);
        if (!s.region || !s.tray) {
          failures.push(`${where}: no board placed`);
          continue;
        }
        if (s.tray.top < s.region.top - 0.5 || s.tray.bottom > s.region.bottom + 0.5)
          failures.push(`${where}: the board runs out of the game region`);
        const above = s.tray.top - s.region.top;
        if (s.dockTop !== null && s.dockBottom !== null) {
          if (s.tray.bottom > s.dockTop + 0.5)
            failures.push(`${where}: the board runs under the controls`);
          if (s.band > MAX_BAND)
            failures.push(
              `${where}: a ${s.band.toFixed(0)} px empty band between the board and the controls (at most ${MAX_BAND})`,
            );
          const foot = s.inner - s.dockBottom;
          if (foot > MAX_FOOT)
            failures.push(
              `${where}: the controls end ${foot.toFixed(0)} px above the bottom (at most ${MAX_FOOT}: thumb reach)`,
            );
          if (s.band > above + MAX_BAND)
            failures.push(
              `${where}: the spare height is under the board (${s.band.toFixed(0)} px) rather than above it (${above.toFixed(0)} px)`,
            );
          rows.push(
            `${where}: above ${above.toFixed(0)}, band ${s.band.toFixed(0)}, foot ${foot.toFixed(0)}`,
          );
        } else {
          const foot = s.inner - Math.max(s.tray.bottom, s.stageFoot ?? 0);
          if (foot > MAX_FOOT)
            failures.push(
              `${where}: no controls below, and the board ends ${foot.toFixed(0)} px above the bottom (at most ${MAX_FOOT})`,
            );
          rows.push(
            `${where}: above ${above.toFixed(0)}, no controls below, foot ${foot.toFixed(0)}`,
          );
        }
        // The phone's status panel (Joe, 15 Nov 2026): in the space above the board wherever there is room, covering
        // nothing the stage draws, its figures exactly the board's own (each number once).
        const shouldShow = s.free >= 72;
        if (shouldShow !== Boolean(s.panel)) failures.push(`${where}: the status panel ${s.panel ? "shows" : "is missing"} with ${s.free.toFixed(0)} px free above the board`);
        if (s.panel && s.panelCovers.length) failures.push(`${where}: the status panel covers ${s.panelCovers.slice(0, 3).join(", ")}`);
        if (s.panel && s.panelFigures.join("|") !== s.boardFigures.join("|")) failures.push(`${where}: the panel shows ${s.panelFigures.join(", ") || "nothing"}, the board ${s.boardFigures.join(", ") || "nothing"}`);
        if (s.panel) rows.push(`${where}: panel ${(s.panel.bottom - s.panel.top).toFixed(0)} px, ${s.panelFigures.length} figure(s)`);
        proofs++;
````

## scripts/app-moments-check.tsx · f2d73cc27

On #729, keep the puzzle figure slot and revised shell predicate intact, including the existing ping and timer-bar assumptions.

[L196–209](https://github.com/Joefed98/brain-blitz-duel/blob/f2d73cc271d1d49b6712a3d84892215f53ae250d/scripts/app-moments-check.tsx#L196-L209)

````tsx
/* 5. Phone panel and the finished strip. */
{
  const gfx = read("src/polish-layout/game-fx.css");
  // The phone panel became the puzzle frame's figure slot (14 Dec 2026, polish-layout/puzzle-frame.css): the board's own
  // figures are hidden only while the slot shows them, the slot shows only where the board leaves room, never in the arena.
  const frameCss = read("src/polish-layout/puzzle-frame.css");
  check(/\[data-round-layout\]\[data-figure-slot="default"\] \[data-goal-progress\],\s*\[data-round-layout\]\[data-figure-slot="default"\] \[data-game-stage\] \[data-hud-pills\]\[data-phone-mirrored\],\s*\[data-round-layout\]\[data-figure-slot="own"\] \[data-figure-twin\] \{\s*visibility: hidden;/.test(frameCss), "the board's own figures are hidden only while the figure slot shows them");
  check(/const slot = hasFigure && space - height >= FIGURE_SLOT_H \+ 2 \* FIGURE_GAP;/.test(read("src/lib/frame/puzzleFrame.ts")), "the slot shows only where there is room");
  check(/layoutMode !== "desktop" && !arenaMount\.arena/.test(read("src/components/duel/PhoneShell.tsx")), "never in the arena (the side panel has it)");
  check(/\[data-frame="puzzle"\] > \.game-frame-header \[data-header-left\] > \[data-finished-ping\] \{\s*inset: auto 12px auto 12px;\s*top: calc\(100% \+ 2px\);/.test(gfx), "a puzzle's finished strip sits under the header (below the timer bar)");
  check(/\[data-frame="arcade"\] > \.game-frame-header \[data-header-left\] > \[data-finished-ping\] \{\s*bottom: 10px;/.test(gfx), "an arcade's strip ends above the bar");
  check(/\[data-frame="arcade"\] > \.game-frame-header \[data-header-left\]:has\(> \[data-finished-ping\]\) > :not\(\[data-finished-ping\]\) \{\s*visibility: hidden;/.test(gfx), "the lines under an arcade's strip are hidden while it shows");
  check(/keep\.push\(box\(el, "timer bar"\)\)/.test(read("scripts/room-extras-check.ts")), "room-extras-check keeps the strip off the timer bar");
}
````

## scripts/phone-gap-check.ts · f2d73cc27

On #729, protect centred placement and the new figure slot instead of the previous panel.

[L239–274](https://github.com/Joefed98/brain-blitz-duel/blob/f2d73cc271d1d49b6712a3d84892215f53ae250d/scripts/phone-gap-check.ts#L239-L274)

````tsx
        }
        const s = await page.evaluate(probe);
        if (!s.region || !s.tray) {
          failures.push(`${where}: no board placed`);
          continue;
        }
        if (s.tray.top < s.region.top - 0.5 || s.tray.bottom > s.region.bottom + 0.5)
          failures.push(`${where}: the board runs out of the game region`);
        // Joe (14 Dec 2026): the board's group centred in its space (puzzle-frame-lib, the frame's own reading).
        const f = await page.evaluate(probeFrame);
        const above = f.groupTop - f.topLimit;
        const below = f.bottomLimit - f.groupBottom;
        const fills = f.groupBottom - f.groupTop >= f.bottomLimit - f.topLimit - MAX_BAND;
        if (s.dockTop !== null && s.dockBottom !== null) {
          if (s.tray.bottom > s.dockTop + 0.5)
            failures.push(`${where}: the board runs under the controls`);
          const foot = s.inner - s.dockBottom;
          if (foot > MAX_FOOT)
            failures.push(
              `${where}: the controls end ${foot.toFixed(0)} px above the bottom (at most ${MAX_FOOT}: thumb reach)`,
            );
          if (!fills && Math.abs(above - below) > MAX_BAND)
            failures.push(`${where}: the board is not centred (${above.toFixed(0)} px above it, ${below.toFixed(0)} px below)`);
          rows.push(
            `${where}: above ${above.toFixed(0)}, below ${below.toFixed(0)}, foot ${foot.toFixed(0)}`,
          );
        } else {
          if (!fills && Math.abs(above - below) > MAX_BAND)
            failures.push(`${where}: the board is not centred (${above.toFixed(0)} px above it, ${below.toFixed(0)} px below)`);
          rows.push(`${where}: above ${above.toFixed(0)}, below ${below.toFixed(0)}, no controls below`);
        }
        // The figure slot (the puzzle frame): covering nothing the stage draws, its figures exactly the board's own.
        if (s.panel && s.panelCovers.length) failures.push(`${where}: the figure slot covers ${s.panelCovers.slice(0, 3).join(", ")}`);
        if (s.panel && s.panelFigures.join("|") !== s.boardFigures.join("|")) failures.push(`${where}: the slot shows ${s.panelFigures.join(", ") || "nothing"}, the board ${s.boardFigures.join(", ") || "nothing"}`);
        if (s.panel) rows.push(`${where}: slot ${(s.panel.bottom - s.panel.top).toFixed(0)} px, ${s.panelFigures.length} figure(s)`);
        proofs++;
````

## scripts/puzzle-frame-check.ts · f2d73cc27

Protect centring, the 72 px figure slot, duplicate suppression and available board space.

[L39–61](https://github.com/Joefed98/brain-blitz-duel/blob/f2d73cc271d1d49b6712a3d84892215f53ae250d/scripts/puzzle-frame-check.ts#L39-L61)

````tsx
    const regionTop = 60 + ((i * 37) % 60);
    const space = 200 + ((i * 53) % 600);
    const height = 40 + ((i * 97) % (space + 80));
    const groupTop = regionTop + ((i * 13) % Math.max(1, space - Math.min(space, height) + 1));
    cases.push({ regionTop, bottomLimit: regionTop + space, groupTop, groupBottom: groupTop + height, hasFigure: i % 3 !== 0 });
  }
  for (const c of cases) {
    const plan = planCentre(c);
    const height = c.groupBottom - c.groupTop;
    const space = c.bottomLimit - c.regionTop;
    const wantSlot = c.hasFigure && space - height >= FIGURE_SLOT_H + 2 * FIGURE_GAP;
    if (plan.slot !== wantSlot) failures.push(`planCentre ${JSON.stringify(c)}: slot ${plan.slot}, wanted ${wantSlot}`);
    const top = c.regionTop + (plan.slot ? FIGURE_SLOT_H : 0);
    const room = c.bottomLimit - top;
    if (height >= room) {
      if (plan.shift !== 0) failures.push(`planCentre ${JSON.stringify(c)}: a group that fills its space moved ${plan.shift}`);
      continue;
    }
    const above = c.groupTop + plan.shift - top;
    const below = c.bottomLimit - (c.groupBottom + plan.shift);
    if (above < 0 || below < 0) failures.push(`planCentre ${JSON.stringify(c)}: moved past its space (${above}, ${below})`);
    else if (Math.abs(above - below) > 1) failures.push(`planCentre ${JSON.stringify(c)}: not centred (${above} above, ${below} below)`);
  }
````

[L161–184](https://github.com/Joefed98/brain-blitz-duel/blob/f2d73cc271d1d49b6712a3d84892215f53ae250d/scripts/puzzle-frame-check.ts#L161-L184)

````tsx
        const s = await page.evaluate(probe);
        if (!s.region) {
          failures.push(`${where}: no game region`);
          continue;
        }
        const above = s.groupTop - s.topLimit;
        const below = s.bottomLimit - s.groupBottom;
        const fills = s.groupBottom - s.groupTop >= s.bottomLimit - s.topLimit - CENTRE_SLACK;
        if (!fills && Math.abs(above - below) > CENTRE_SLACK)
          failures.push(`${where}: the board is not centred (${above.toFixed(0)} px above it, ${below.toFixed(0)} px below)`);
        if (s.slot) {
          // Its top: the play space's, or the foot of a row the stage lays over its column's top.
          const at = s.slot.top - (s.slotTopRow !== null && Math.abs(s.slot.top - s.slotTopRow) <= 1 ? s.slotTopRow : s.region.top);
          const place = `${at.toFixed(0)},${(s.slot.left - s.region.left).toFixed(0)},${(s.slot.bottom - s.slot.top).toFixed(0)}`;
          slots.set(where, place);
          if (place !== "0,12,72") failures.push(`${where}: the figure slot is at ${place} (top, left, height), not 0,12,72`);
          if (s.covers.length) failures.push(`${where}: the figure slot covers ${s.covers.slice(0, 3).join(", ")}`);
          if (!s.slotFigures.length) failures.push(`${where}: the figure slot shows with nothing in it`);
        }
        if (s.twice.length) failures.push(`${where}: ${s.twice.join(", ")} shows twice on screen`);
        // Down to the home-bar strip (its last 50 px meet the screen's edge colour, as on every screen).
        const [r, g, b] = await colourAt(page, 2, h - 70);
        if (Math.max(r, g, b) < 28) failures.push(`${where}: the screen is near-black 70 px above the bottom (rgb ${r}, ${g}, ${b})`);
        draws++;
````

Keep finish effects inside the board and respect reduced motion.

[L190–244](https://github.com/Joefed98/brain-blitz-duel/blob/f2d73cc271d1d49b6712a3d84892215f53ae250d/scripts/puzzle-frame-check.ts#L190-L244)

````tsx
    try {
      const fx = async (kind: "win" | "loss", wait: number) => {
        const ms = await page.evaluate(([k, t]) => {
          const play = (window as unknown as { __duelzBoardFinish?: (kind: string, type: string) => number }).__duelzBoardFinish;
          return play ? play(k as string, t as string) : -1;
        }, [kind, game] as const);
        await page.waitForTimeout(wait);
        const seen = await page.evaluate(() => {
          const el = document.querySelector<HTMLElement>("[data-board-finish-fx]");
          const tray = document.querySelector("[data-game-tray][data-placed]")?.getBoundingClientRect();
          if (!el) return null;
          const r = el.getBoundingClientRect();
          return {
            kind: el.getAttribute("data-board-finish-fx"),
            reduced: el.hasAttribute("data-reduced"),
            opacity: Number(getComputedStyle(el).opacity),
            off: tray ? Math.max(Math.abs(r.left - tray.left), Math.abs(r.top - tray.top), Math.abs(r.right - tray.right), Math.abs(r.bottom - tray.bottom)) : 99,
          };
        });
        return { ms, seen };
      };
      // The win is unmistakable (Joe, 14 Dec 2026): the board itself lights up and a glow shows round it; the loss dims it.
      const box = await page.evaluate(() => {
        const t = document.querySelector("[data-game-tray][data-placed]")?.getBoundingClientRect();
        return t ? { x: t.left, y: t.top, w: t.width, h: t.height } : null;
      });
      const inside = box && { x: box.x + 6, y: box.y + 6, width: box.w - 12, height: box.h - 12 };
      const band = box && box.y > 30 ? { x: box.x + box.w * 0.25, y: box.y - 22, width: box.w * 0.5, height: 14 } : null;
      const before = inside ? { board: await meanLight(page, inside), round: band ? await meanLight(page, band) : 0 } : null;
      const win = await fx("win", 1500);
      if (before && inside) {
        const lit = await meanLight(page, inside);
        if (lit - before.board < WIN_LIGHT) failures.push(`${game}: the win lights the board only ${(lit - before.board).toFixed(1)} brighter (want ${WIN_LIGHT}+)`);
        if (band) {
          const glow = await meanLight(page, band);
          if (glow - before.round < WIN_GLOW) failures.push(`${game}: the win's glow round the board is only ${(glow - before.round).toFixed(1)} brighter (want ${WIN_GLOW}+)`);
        }
        await fx("loss", 1200);
        const dimmed = await meanLight(page, inside);
        if (lit - dimmed < WIN_LIGHT) failures.push(`${game}: the win and the loss look alike on the board (${lit.toFixed(1)} against ${dimmed.toFixed(1)})`);
      }
      if (win.ms < 0) failures.push(`${game}: no finish hook on the page`);
      else if (!win.seen) failures.push(`${game}: the win drew nothing on the board`);
      else {
        if (win.seen.kind !== "win" || win.seen.opacity < 0.99) failures.push(`${game}: the win ended ${win.seen.kind} at opacity ${win.seen.opacity}`);
        if (win.seen.off > 1) failures.push(`${game}: the win is ${win.seen.off.toFixed(1)} px off the board's box`);
      }
      await page.emulateMedia({ reducedMotion: "reduce" });
      const calm = await fx("win", 500);
      if (!calm.seen || calm.seen.kind !== "win" || !calm.seen.reduced || calm.seen.opacity < 0.99)
        failures.push(`${game}: the reduced-motion win ended ${calm.seen?.kind ?? "absent"}${calm.seen?.reduced ? "" : " (not reduced)"} at opacity ${calm.seen?.opacity}`);
      if (calm.ms > 300) failures.push(`${game}: the reduced-motion win runs ${calm.ms} ms`);
      const loss = await fx("loss", 500);
      if (!loss.seen) failures.push(`${game}: the loss drew nothing on the board`);
      else if (loss.seen.kind !== "loss" || !loss.seen.reduced || loss.seen.opacity < 0.99)
````

## scripts/puzzle-frame-check.ts · a52e20b0b

Pattern also recognises a stage-owned finish. Preserve that path and the board bounds when integrating.

[L190–248](https://github.com/Joefed98/brain-blitz-duel/blob/a52e20b0b6780e48289f1ed5c9ec8a94d0f77334/scripts/puzzle-frame-check.ts#L190-L248)

````tsx
    try {
      const fx = async (kind: "win" | "loss", wait: number) => {
        const ms = await page.evaluate(([k, t]) => {
          const play = (window as unknown as { __duelzBoardFinish?: (kind: string, type: string) => number }).__duelzBoardFinish;
          return play ? play(k as string, t as string) : -1;
        }, [kind, game] as const);
        await page.waitForTimeout(wait);
        const seen = await page.evaluate(() => {
          const el = document.querySelector<HTMLElement>("[data-board-finish-fx]");
          const tray = document.querySelector("[data-game-tray][data-placed]")?.getBoundingClientRect();
          // Changed with Joe's approval (the Pattern redesign): a stage with its own finish (useBoardFinish) draws in its own
          // world; the frame still marks the board, and the brightness assertions still judge its pixels.
          const own = !el && document.querySelector("[data-game-arena][data-board-finished]");
          if (own) return { kind: own.getAttribute("data-board-finished"), reduced: matchMedia("(prefers-reduced-motion: reduce)").matches, opacity: 1, off: 0 };
          if (!el) return null;
          const r = el.getBoundingClientRect();
          return {
            kind: el.getAttribute("data-board-finish-fx"),
            reduced: el.hasAttribute("data-reduced"),
            opacity: Number(getComputedStyle(el).opacity),
            off: tray ? Math.max(Math.abs(r.left - tray.left), Math.abs(r.top - tray.top), Math.abs(r.right - tray.right), Math.abs(r.bottom - tray.bottom)) : 99,
          };
        });
        return { ms, seen };
      };
      // The win is unmistakable (Joe, 14 Dec 2026): the board itself lights up and a glow shows round it; the loss dims it.
      const box = await page.evaluate(() => {
        const t = document.querySelector("[data-game-tray][data-placed]")?.getBoundingClientRect();
        return t ? { x: t.left, y: t.top, w: t.width, h: t.height } : null;
      });
      const inside = box && { x: box.x + 6, y: box.y + 6, width: box.w - 12, height: box.h - 12 };
      const band = box && box.y > 30 ? { x: box.x + box.w * 0.25, y: box.y - 22, width: box.w * 0.5, height: 14 } : null;
      const before = inside ? { board: await meanLight(page, inside), round: band ? await meanLight(page, band) : 0 } : null;
      const win = await fx("win", 1500);
      if (before && inside) {
        const lit = await meanLight(page, inside);
        if (lit - before.board < WIN_LIGHT) failures.push(`${game}: the win lights the board only ${(lit - before.board).toFixed(1)} brighter (want ${WIN_LIGHT}+)`);
        if (band) {
          const glow = await meanLight(page, band);
          if (glow - before.round < WIN_GLOW) failures.push(`${game}: the win's glow round the board is only ${(glow - before.round).toFixed(1)} brighter (want ${WIN_GLOW}+)`);
        }
        await fx("loss", 1200);
        const dimmed = await meanLight(page, inside);
        if (lit - dimmed < WIN_LIGHT) failures.push(`${game}: the win and the loss look alike on the board (${lit.toFixed(1)} against ${dimmed.toFixed(1)})`);
      }
      if (win.ms < 0) failures.push(`${game}: no finish hook on the page`);
      else if (!win.seen) failures.push(`${game}: the win drew nothing on the board`);
      else {
        if (win.seen.kind !== "win" || win.seen.opacity < 0.99) failures.push(`${game}: the win ended ${win.seen.kind} at opacity ${win.seen.opacity}`);
        if (win.seen.off > 1) failures.push(`${game}: the win is ${win.seen.off.toFixed(1)} px off the board's box`);
      }
      await page.emulateMedia({ reducedMotion: "reduce" });
      const calm = await fx("win", 500);
      if (!calm.seen || calm.seen.kind !== "win" || !calm.seen.reduced || calm.seen.opacity < 0.99)
        failures.push(`${game}: the reduced-motion win ended ${calm.seen?.kind ?? "absent"}${calm.seen?.reduced ? "" : " (not reduced)"} at opacity ${calm.seen?.opacity}`);
      if (calm.ms > 300) failures.push(`${game}: the reduced-motion win runs ${calm.ms} ms`);
      const loss = await fx("loss", 500);
      if (!loss.seen) failures.push(`${game}: the loss drew nothing on the board`);
      else if (loss.seen.kind !== "loss" || !loss.seen.reduced || loss.seen.opacity < 0.99)
````
