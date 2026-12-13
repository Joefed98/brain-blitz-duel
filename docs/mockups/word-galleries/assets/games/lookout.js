/* Lookout (mockups only): found words in gold loops; once every theme word is found, the unused letters light in reading
   order and spell the bonus line; Expert has no letter-count chips. */
(function () {
  const { h } = K;
  const B = window.BOARDS.wordsearch;
  // The mock's hidden line for Easy's 34 unused cells (today's fill is random letters; see the page's note).
  const LINE = ["AND", "THE", "LAST", "HOME", "TO", "FIND", "IS", "A", "RABBIT", "HUTCH"];

  function geometry(p) {
    return { n: p.size, rows: p.rows || p.size };
  }
  function easyWithLine() {
    const p = JSON.parse(JSON.stringify(B.easy));
    const used = new Set(p.placements.flatMap((x) => x.cells));
    const free = [...Array(p.size * (p.rows || p.size)).keys()].filter((i) => !used.has(i));
    const letters = LINE.join("");
    if (letters.length !== free.length) throw new Error(`line ${letters.length} vs ${free.length} free`);
    const g = [...p.grid];
    free.forEach((i, k) => (g[i] = letters[k]));
    p.grid = g.join("");
    p.free = free;
    return p;
  }

  function board(level, w, hh, st) {
    const p = st.p || B[level];
    const { n, rows } = geometry(p);
    const found = new Set(st.found ?? p.placements.slice(0, Math.ceil(p.placements.length / 2)).map((x) => x.word));
    const chips = level !== "expert";
    const ctrl = chips
      ? h("div.lk-chips", p.placements.map((x) => h("span" + (found.has(x.word) ? ".got" : ""), found.has(x.word) ? x.word : x.word.length)), h("span.star", "★ ?"))
      : h("div.lk-chips", h("span", { style: { color: "var(--jz-text-3)", background: "transparent" } }, "No counts at Expert: find them all"));
    const ph = K.phone({
      w, h: hh, game: "lookout", name: "Lookout", level, timer: 0.6,
      figure: { v: [...found].length, of: p.wordCount, lab: "words" },
      side: [h("span.chip", h("b", p.category))],
      ctrlH: chips ? (p.placements.length > 6 ? 62 : 62) : 28,
      ctrl,
      stage: (sw, sh, P) => {
        const g = n >= 10 ? 1 : 3;
        const f = K.fitCell(n, rows, sw + 18, sh - (st.strip ? 50 : 0), g, 48);
        const c = f.cell;
        const box = h("div.lk-board", { style: { "--c": c + "px", "--g": g + "px", "--n": n } });
        P._cells = [...p.grid].map((ch) => { const el = h("div", { "data-wa": "tile-sm" }, ch); box.append(el); return el; });
        const pt = (i) => [(i % n) * (c + g) + c / 2, Math.floor(i / n) * (c + g) + c / 2];
        const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        P._loops = {};
        const r = c * 0.47;
        for (const x of p.placements) {
          const a = pt(x.cells[0]), b = pt(x.cells[x.cells.length - 1]);
          const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
          const ang = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;
          // a capsule round the word, like a pen ring: a gold outline over a faint gold wash
          const ring = document.createElementNS("http://www.w3.org/2000/svg", "rect");
          ring.setAttribute("x", a[0] - r); ring.setAttribute("y", a[1] - r);
          ring.setAttribute("width", len + 2 * r); ring.setAttribute("height", 2 * r);
          ring.setAttribute("rx", r);
          ring.setAttribute("transform", `rotate(${ang} ${a[0]} ${a[1]})`);
          ring.setAttribute("class", "lk-loop");
          P._loops[x.word] = ring;
          ring.style.display = found.has(x.word) ? "" : "none";
          svg.append(ring);
          if (found.has(x.word)) x.cells.forEach((i) => P._cells[i].classList.add("in-loop"));
        }
        box.append(svg);
        P._pt = pt;
        P._meta = { text: `cell ${c} px, ${n} × ${rows}`, bad: !f.ok };
        const wrap = h("div", { style: { display: "flex", flexDirection: "column", alignItems: "center" } }, box);
        if (st.strip) { P._strip = h("div.lk-strip"); wrap.append(P._strip); }
        return wrap;
      },
    });
    ph._lk = { p, n };
    return ph;
  }

  const mid = (level, w, hh) => board(level, w, hh, {});

  /** The loops are gold capsule outlines: a wide stroke with its middle cut back to the tiles. */
  function capsule(ph) {
    ph.querySelectorAll(".lk-board svg line").forEach((l) => { l.style.stroke = "var(--jz-gold)"; l.style.strokeOpacity = ".32"; });
  }

  /** The animated bonus: the theme words are found one by one, then the unused letters light in reading order. */
  function playBonus(ph, speed = 1) {
    const { p } = ph._lk;
    let t = 700;
    const todo = p.placements.filter((x) => ph._loops[x.word].style.display === "none");
    todo.forEach((x) => {
      setTimeout(() => {
        const l = ph._loops[x.word];
        l.style.display = "";
        l.classList.add("draw");
        x.cells.forEach((i) => ph._cells[i].classList.add("in-loop"));
        const fig = ph.querySelector(".fig .v"); fig.textContent = +fig.textContent + 1;
        const chip = [...ph.querySelectorAll(".lk-chips span")].find((s) => !s.classList.contains("got") && !s.classList.contains("star") && +s.textContent === x.word.length);
        if (chip) { chip.classList.add("got"); chip.textContent = x.word; }
      }, t);
      t += 900 * speed;
    });
    setTimeout(() => {
      ph.querySelector(".fig").classList.add("gold");
      ph.querySelector(".ph-stage").append(h("div.juice", "All found: read the rest"));
      ph._cells.forEach((el, i) => { if (!p.free.includes(i)) el.classList.add("off"); });
    }, t);
    t += 900;
    // the unused letters, in reading order, light one by one and build the line under the board
    let wi = 0, li = 0;
    const words = LINE.map((w) => h("span.w"));
    p.free.forEach((cell, k) => {
      setTimeout(() => {
        const word = LINE[wi];
        const bonus = wi === LINE.length - 1;
        ph._cells[cell].classList.add(bonus ? "bonus" : "line");
        if (li === 0) { ph._strip.append(words[wi]); if (bonus) words[wi].classList.add("bonus"); }
        words[wi].textContent += word[li];
        li++;
        if (li === word.length) { wi++; li = 0; }
      }, t + k * 150 * speed);
    });
    t += p.free.length * 150 * speed + 300;
    setTimeout(() => {
      const st = ph.querySelector(".ph-stage .juice"); if (st) st.remove();
      ph.querySelector(".ph-stage").append(h("div.juice", "Bonus word: HUTCH"));
      const star = ph.querySelector(".lk-chips .star"); if (star) star.textContent = "★ HUTCH";
    }, t);
    return t;
  }

  function finish(mode, w, hh) {
    const p = B.normal;
    if (mode === "win") {
      const ph = board("normal", w, hh, { found: p.placements.map((x) => x.word) });
      Object.values(ph._loops).forEach((l) => l.classList.add("pale"));
      ph._cells.forEach((c) => c.classList.remove("in-loop"));
      const groups = p.placements.map((x) => [...x.cells.map((i) => ph._cells[i]), ph._loops[x.word]]);
      groups.forEach((g) => g.forEach((el) => { if (el.dataset && el.dataset.wa) el.dataset.wa = "tile-sm"; }));
      p.placements.forEach((x, i) => setTimeout(() => ph._loops[x.word].classList.remove("pale"), 500 + i * 520));
      return { phone: ph, groups: groups.map((g) => g.slice(0, -1)), opts: { juice: "All six found" } };
    }
    const ph = board("normal", w, hh, { found: p.placements.slice(0, 3).map((x) => x.word) });
    const groups = p.placements.slice(3).map((x) => { const l = ph._loops[x.word]; l.style.display = ""; return [l]; });
    return { phone: ph, groups, opts: { juice: "The three you missed" } };
  }

  function page() {
    return {
      crumb: "Lookout",
      title: "Lookout",
      lede: "Found words wear a gold capsule loop. Once every theme word is found, the letters no word used light up in reading order and spell the bonus line, word by word, under the board; the bonus word itself lights gold. Expert drops the letter-count chips. Real deals; the bonus page uses Easy’s real placements with the leftover squares refilled (see the note).",
      notes: [
        "<b>New stamp, and a generator change.</b> Today the leftover letters are random fill: Easy leaves 34, Normal 65 and Expert 66, and only the bonus word’s 4 or 5 are meaningful. For the leftovers to spell something, the deal must fill every unused square in reading order with a line that ends in the bonus word (mocked: “And the last home to find is a rabbit hutch”, exactly 34 letters). That is a new <code>wordSearchRev</code> and a bank of lines per theme and size.",
        "Expert with no letter-count chips is display and rules: the chips are information, so I’d stamp it too.",
      ],
      sections: [
        { title: "Today beside the new layout", text: "Mid-play: half the theme words found.", rows: K.compareRows("lookout", "wordsearch", mid) },
        {
          title: "The bonus line (animated)",
          text: 'The full animation is on its own page: <a href="lookout-bonus.html">watch the bonus line light up</a>. Stills: the last theme word found, and the line complete.',
          rows: [{ title: "Easy, 390 × 844", cols: [
            { id: "lookout-bonus-start-390x844", cap: "All found", w: 390, h: 844, wait: 3900, make: () => board("easy", 390, 844, { p: easyWithLine(), strip: true, found: easyWithLine().placements.slice(0, 2).map((x) => x.word) }), after: (ph) => playBonus(ph, 0.7) },
            { id: "lookout-bonus-end-390x844", cap: "The line, and the bonus", w: 390, h: 844, wait: 12500, make: () => board("easy", 390, 844, { p: easyWithLine(), strip: true, found: easyWithLine().placements.slice(0, 2).map((x) => x.word) }), after: (ph) => playBonus(ph, 0.7) },
          ] }],
        },
      ],
      footer: '<a href="finish-lookout.html">The finish: win and loss</a>',
    };
  }

  function bonusPage() {
    return {
      crumb: "Lookout, the bonus line",
      title: "Lookout: the bonus line",
      lede: "Watch it happen: the last theme words are found, the board dims everything already used, then the leftover letters light one by one in reading order and spell the line under the board. The last word is the bonus word, in gold.",
      notes: ["The leftover squares here are refilled for the mock (today they are random letters): Easy’s real placements, 34 leftover squares, one 34-letter line."],
      sections: [
        {
          title: "Easy, both sizes",
          node: () => h("div.btnrow", h("button", { onclick: () => location.reload() }, "Play again")),
          rows: [{ cols: [
            { id: "lookout-bonus-live-390x844", cap: "390 × 844", w: 390, h: 844, wait: 16000, make: () => board("easy", 390, 844, { p: easyWithLine(), strip: true, found: easyWithLine().placements.slice(0, 2).map((x) => x.word) }), after: (ph) => playBonus(ph) },
            { id: "lookout-bonus-live-375x667", cap: "375 × 667", w: 375, h: 667, wait: 16000, make: () => board("easy", 375, 667, { p: easyWithLine(), strip: true, found: easyWithLine().placements.slice(0, 2).map((x) => x.word) }), after: (ph) => playBonus(ph) },
          ] }],
        },
      ],
    };
  }
  window.G = window.G || {};
  window.G.lookout = { B, board, mid, finish, page, bonusPage, easyWithLine, playBonus };
})();
