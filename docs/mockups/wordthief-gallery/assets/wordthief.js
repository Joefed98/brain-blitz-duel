/*
 * Word Thief gallery (mockups only, Dec 2026): Word Thief drawn on the signed-off Word layout (the Word galleries'
 * kit: header 52, the one big figure 48, the board centred between them and the controls, the Word blue all the way
 * down, the rendered lit tiles). The deal is the real one today's pictures were taken from: seed 77 at Normal, its
 * letter feed and timings, and the good kit's moves (wordthief-kits.ts), so each frame shows the same moment as the
 * TODAY capture beside it.
 */
(function () {
  const { h } = K;
  const DEAL = { letters: "UNIRARRELKTOTIONNOBLIEST", firstMs: 1500, everyMs: 2400, goal: 12, freeRejects: 4, minLen: 3 };
  const POINTS = [0, 0, 0, 1, 2, 4, 6, 9];
  const pts = (w) => POINTS[Math.min(7, w.length)];
  const arrived = (ms) => Math.max(0, Math.min(DEAL.letters.length, Math.floor((ms - DEAL.firstMs) / DEAL.everyMs) + 1));

  /** The pool at ms: the letters arrived, less every letter the bank holds (by count, in arrival order). */
  function poolAt(ms, bank) {
    const need = {};
    for (const w of bank) for (const c of w) need[c] = (need[c] || 0) + 1;
    const out = [];
    [...DEAL.letters.slice(0, arrived(ms))].forEach((c, i) => {
      if (need[c]) need[c]--;
      else out.push({ c, i });
    });
    return out;
  }

  /** A word as lit tiles. */
  const tiles = (wd, cls, attrs) => [...wd].map((c, k) => h("div" + (cls || ""), { "data-wa": "tile", ...(attrs ? attrs(c, k) : {}) }, c));

  /**
   * One phone at a moment. m = { ms, bank, sel (bank slot being grown), build [{c, from: "word"|"pool", k}], hint,
   * tone ("warn"|"ok"), tries, done, finish }
   */
  function phone(m, w, hh) {
    const bank = m.bank || [];
    const total = bank.reduce((s, x) => s + pts(x), 0);
    const pool = poolAt(m.ms, bank);
    const usedPool = new Set((m.build || []).filter((b) => b.from === "pool").map((b) => b.k));
    const usedWord = new Set((m.build || []).filter((b) => b.from === "word").map((b) => b.k));
    const n = arrived(m.ms);
    const goalHit = total >= DEAL.goal;
    const ctrlH = m.finish ? 20 + 10 + 52 : 20 + 8 + 60 + 10 + 52;
    const timeLeft = Math.max(0, 1 - m.ms / 90000);
    const build = m.build || [];
    const ph = K.phone({
      w, h: hh, game: "wordthief", name: "Word Thief", level: "normal", timer: m.timer ?? timeLeft,
      figure: { v: total, of: DEAL.goal, lab: "points", cls: goalHit && !m.finish ? "gold" : "" },
      side: [h("span.chip.tries", "Tries ", h("b", m.tries ?? DEAL.freeRejects))],
      ctrlH,
      ctrl: h(
        "div.wt-ctrl",
        h("div.wt-hint" + (m.tone ? "." + m.tone : ""), m.hint || ""),
        m.finish ? null : h(
          "div.wt-well" + (m.tone === "warn" ? ".shake" : ""),
          build.length
            ? h("div.wt-build", build.map((b) => h("div", { "data-wa": "tile", "data-t": m.tone === "warn" ? "red" : b.from === "word" ? "teal" : null }, b.c)))
            : h("span.wt-ph", m.finish ? "" : "Tap letters to spell a word"),
        ),
        h(
          "div.wt-btns",
          h("div.wbtn.navy" + (build.length ? "" : ".off"), "Clear"),
          goalHit && !m.finish ? h("div.wbtn.navy.done", "Done") : null,
          h("div.wbtn.gold" + (build.length >= DEAL.minLen && m.tone !== "warn" ? "" : ".off"), "Enter"),
        ),
      ),
      stage: (sw, sh, P) => {
        // The pool: six a row (seven past 18 letters), as large as the width allows (56 px at most).
        // At the finish the pool closes: its leftovers shrink to one small row, and the board goes to your words.
        const cols = m.finish ? Math.max(1, pool.length) : pool.length > 18 ? 7 : 6;
        const gap = m.finish ? 4 : 7;
        const p = m.finish ? 28 : Math.max(36, Math.min(56, Math.floor((sw - 28 - gap * (cols - 1)) / cols)));
        const rows = Math.max(1, Math.ceil(pool.length / cols));
        const trayRows = m.finish ? 1 : Math.max(rows, 2);
        const trayH = trayRows * p * 1.08 + (trayRows - 1) * gap + 28;
        const secH = 3 * 30 + 16;
        // Your words take the rest of the board: the largest word tile (28 to 46 px) whose rows fit it.
        const bankH = Math.max(90, sh - 8 - trayH - secH - (m.missed ? 0 : 0));
        const words = [...bank, ...(m.missed || [])];
        const fits = (bb) => {
          const ww = (wd) => wd.length * bb + (wd.length - 1) * 3 + 6 + 4 + 24;
          let rowsN = words.length ? 1 : 0, x = 0;
          for (const wd of words) { const v = ww(wd); if (x && x + 12 + v > sw - 20) { rowsN++; x = v; } else x += (x ? 12 : 0) + v; }
          const hh2 = rowsN * (bb * 1.08 + 6) + Math.max(0, rowsN - 1) * 10 + 24 + (m.missed ? 52 : 0);
          return hh2 <= bankH;
        };
        let b = 46;
        while (b > 28 && !fits(b)) b--;
        const node = h("div.wt-board", { style: { width: sw + "px", height: sh - 8 + "px", "--p": p + "px", "--b": b + "px", "--gap": gap + "px" } });
        // The bank.
        const bankEl = h("div.wt-bank");
        if (!bank.length && !m.missed) bankEl.append(h("div.wt-ghost", h("span", "Your words land here"), h("span.s", "Tap one to grow it")));
        P._words = bank.map((wd, slot) => {
          const isSel = m.sel === slot;
          const chip = h(
            "div.wt-word" + (isSel ? ".sel" : ""),
            h("div.t", tiles(wd, "", (c, k) => ({ "data-t": isSel && usedWord.has(k) ? "dim" : null }))),
            h("span.pt", "+" + pts(wd)),
          );
          bankEl.append(chip);
          return chip;
        });
        node.append(h("div.wt-sec", h("span", "Your words"), h("span.r", "")), bankEl);
        // The letters still held (a loss): the best words the feed held, dropped in at the finish.
        if (m.missed) {
          const miss = h("div.wt-missed", m.missed.map((wd) => h("div.wt-word.miss", h("div.t", tiles(wd, "", (c) => ({ "data-miss": c }))), h("span.pt", "+" + pts(wd)))));
          bankEl.append(h("div.wt-div", "The letters held"), miss);
          P._missed = [...miss.children].map((c) => [...c.querySelectorAll("[data-wa]")]);
        }
        // The feed: one pip a letter, the arrived ones lit, the next one breathing.
        const feed = h(
          "div.wt-feed",
          [...DEAL.letters].map((_, i) => h("i" + (i < n ? ".on" : i === n ? ".next" : ""))),
        );
        const tray = h(
          "div.wt-tray" + (m.finish ? ".closed" : ""),
          { style: { height: trayH + "px" } },
          pool.length
            ? h("div.wt-pool" + (m.finish ? ".small" : ""), { style: { gridTemplateColumns: `repeat(${Math.min(cols, Math.max(1, pool.length))}, var(--p))` } },
              pool.map((x) => h("div" + (x.i === n - 1 && !m.finish && !m.noNew ? ".new" : ""), { "data-wa": "tile", "data-t": usedPool.has(x.i) || m.finish ? "dim" : null }, x.c)))
            : h("span.wt-empty", n >= DEAL.letters.length ? "Every letter is out" : "Letters arrive here"),
        );
        node.append(h("div.wt-sec", h("span", "Pool"), feed), tray);
        P._meta = { text: `pool tiles ${p} px, word tiles ${b} px`, bad: p < K.MIN_CELL };
        return node;
      },
    });
    return ph;
  }

  // The moments of today's pictures (seed 77, Normal), each at the ms today's capture was taken.
  const M = {
    early: { ms: 6600, bank: [], hint: "Spell a word of 3 or more letters" },
    banked: { ms: 26000, bank: ["AKIN"], hint: "AKIN banked, +2", tone: "ok" },
    grow: {
      ms: 28600, bank: ["AKIN"], sel: 0, hint: "Grow AKIN: all its letters + a new one",
      build: [{ c: "I", from: "word", k: 2 }, { c: "N", from: "word", k: 3 }, { c: "T", from: "pool", k: 10 }, { c: "A", from: "word", k: 0 }, { c: "K", from: "word", k: 1 }, { c: "E", from: "pool", k: 7 }],
    },
    grown: { ms: 28800, bank: ["INTAKE"], hint: "INTAKE banked, +6 for the grow", tone: "ok", noNew: true },
    refused: { ms: 31000, bank: ["INTAKE"], tries: 3, hint: "Not in the word list · 3 tries left", tone: "warn", build: [{ c: "R", from: "pool", k: 3 }, { c: "U", from: "pool", k: 0 }, { c: "L", from: "pool", k: 8 }] },
    mid: { ms: 50000, bank: ["RUIN", "RARE", "TOOL", "INTO"], hint: "Tap a word to grow it", noNew: false },
    late: { ms: 66000, bank: ["RUIN", "RARE", "STOOL", "INTO", "LINK", "BET"], hint: "Goal reached: keep going or tap Done" },
  };
  const LIST = [
    ["early", "stage-early", "The first letters", "Three letters in; nothing banked yet."],
    ["banked", "stage-banked", "A word banked", "AKIN banked by real taps, 11 letters in."],
    ["grow", "stage-grow", "Growing a word", "AKIN picked to grow; INTAKE being spelled from its letters (teal) and the pool’s."],
    ["grown", "stage-grown", "The grown word", "INTAKE takes AKIN’s place."],
    ["refused", "stage-refused", "A refused try", "Three pool letters that are not a word."],
    ["mid", "stage-mid", "Mid-round", "50 s in: four words, the pool’s leftovers. The good kit’s own moves."],
    ["late", "stage-late", "Goal reached", "66 s in: every letter used, 13 of 12, Done on offer."],
  ];

  /** Today beside the mockup, at both sizes, one moment a row. */
  function compare() {
    const rows = [];
    for (const [key, today, title] of LIST)
      for (const [w, hh] of K.SIZES)
        rows.push({
          title: `${title}, ${w} × ${hh}`,
          cols: [
            { today: `${today}-${w}x${hh}`, cap: "Today", w, h: hh },
            { id: `wordthief-${key}-${w}x${hh}`, cap: "New", w, h: hh, make: () => phone(M[key], w, hh), metaFrom: (p) => p._meta || { text: "" } },
          ],
        });
    return rows;
  }

  /**
   * The finish. Win: the words you banked light gold one by one, the figure turns gold, "Goal reached". Loss: the
   * time runs out short of the goal; the pool closes and the best words the letters held drop into the board.
   */
  function finish(mode, w, hh) {
    if (mode === "win") {
      const ph = phone({ ms: 90000, bank: M.late.bank, finish: true, timer: 0, hint: "Longest STOOL · the goal at 58 s", tone: "ok" }, w, hh);
      return { phone: ph, groups: ph._words.map((c) => [...c.querySelectorAll("[data-wa]")]), opts: { juice: "Goal reached", step: 480 } };
    }
    const ph = phone({ ms: 90000, bank: ["RUIN", "RARE", "INTO", "BET"], finish: true, timer: 0, hint: "The best you missed: TENSION, +9", missed: ["TENSION", "TOOLKIT", "BARREL"] }, w, hh);
    return { phone: ph, groups: ph._missed, opts: { juice: "Time’s up", step: 700 } };
  }

  /** Finish rows: today's reveal beside the four moments, win and loss at both sizes. */
  function finishRows() {
    const rows = [];
    for (const mode of ["win", "loss"])
      for (const [w, hh] of K.SIZES)
        rows.push({
          title: `${mode === "win" ? "Win" : "Loss"}, ${w} × ${hh}`,
          cols: [
            { today: `reveal-${w}x${hh}`, cap: "Today (the reveal)", w, h: hh },
            ...[1, 2, 3, 4].map((k) => ({
              id: `wordthief-${mode}-${k}-${w}x${hh}`, cap: `${k} of 4`, w, h: hh,
              make: () => { const r = finish(mode, w, hh); r.phone._finish = r; return r.phone; },
              after: (p) => K.finishAt(p, p._finish.groups, mode, k / 4, p._finish.opts),
            })),
          ],
        });
    return rows;
  }

  window.WT = { phone, compare, finish, finishRows, M, poolAt, arrived };
})();
