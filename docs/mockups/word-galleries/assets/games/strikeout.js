/* Strikeout (mockups only): every word shows its first letter at the start, a big strikes counter, solved words gold. */
(function () {
  const { h } = K;
  const B = window.BOARDS.strikeout;
  const VOWELS = new Set("AEIOU");
  const GUESS = ["E", "R", "S", "T", "O", "B", "M"]; // a mid-play run's guesses on the current word

  function rows(p) {
    return p.words.map((w, i) => ({ word: w, given: (p.givens[i] || "").padEnd(w.length, "_") }));
  }

  function keyboard(guessed, word) {
    const R = ["QWERTYUIOP", "ASDFGHJKL", "ZXCVBNM"];
    return h(
      "div.kb",
      R.map((r, i) =>
        h(
          "div.r",
          i === 2 ? h("div.del", { "data-wa": "key" }, "⌫") : null,
          [...r].map((ch) => {
            const g = guessed.includes(ch);
            const hit = g && word.includes(ch);
            return h("div" + (g ? (hit ? ".hit" : ".wrong") : ""), { "data-wa": "key", "data-t": g ? "dim" : null }, ch);
          }),
          i === 2 ? h("div.wbtn.gold.solve", "Solve") : null,
        ),
      ),
    );
  }

  /** state: solved (count of words done), guessed (letters on the current word). */
  function board(level, w, hh, st) {
    const p = B[level];
    const R = rows(p);
    const len = Math.max(...p.words.map((x) => x.length));
    const max = p.maxStrikes ?? 12;
    const cur = R[st.solved];
    const wrong = cur ? st.guessed.filter((ch) => !cur.word.includes(ch)).length : 0;
    const left = max - (st.strikesUsed ?? wrong + 2);
    const vowelsMax = p.maxVowels ?? 3;
    const vowelsUsed = cur ? st.guessed.filter((ch) => VOWELS.has(ch)).length : 0;
    const ctrlH = 3 * 48 + 2 * 6;
    const ph = K.phone({
      w, h: hh, game: "strikeout", name: "Strikeout", level, timer: 0.64,
      figure: { v: st.solved, of: p.words.length, lab: "words" },
      side: [
        h("span.vow", [...Array(vowelsMax)].map((_, i) => h("i" + (i < vowelsUsed ? ".used" : "")))),
        h("div.strikes", h("span.v" + (left <= 2 ? ".red" : left <= 4 ? ".warn" : ""), left), h("span.lab", "strikes left")),
      ],
      ctrlH,
      ctrl: keyboard(st.guessed, cur ? cur.word : ""),
      stage: (sw, sh, P) => {
        const c = Math.min(48, Math.floor((sw - 28 - (len - 1) * 4) / len));
        const cw = Math.min(Math.round(c * 1.12), Math.floor((sw - (len - 1) * 4) / len)); // round 2: the word you are on, wider
        // Round 3: the stack fills the space between the header and the keyboard (taller tiles, wider gaps), centred.
        const rh = Math.round(c * 1.45), ch = Math.round(c * 1.9);
        const rg = Math.max(8, Math.min(28, Math.floor((sh - 64 - (R.length - 1) * rh - ch) / (R.length - 1))));
        const box = h("div.so-board", { style: { "--c": c + "px", "--cw": cw + "px", "--rh": rh + "px", "--ch": ch + "px", "--rg": rg + "px" } });
        P._groups = [];
        P._miss = [];
        R.forEach((r, i) => {
          const solved = i < st.solved || st.all;
          const isCur = i === st.solved && !st.all;
          const row = h("div.so-row" + (isCur ? ".cur" : !solved ? ".next" : ""));
          const g = [];
          const miss = [];
          [...r.word].forEach((ch, k) => {
            const show = solved || k === 0 || (isCur && (r.given[k] !== "_" || st.guessed.includes(ch)));
            const t = solved ? (st.all ? null : "gold") : isCur ? null : "slate";
            const el = h("div", { "data-wa": "tile", "data-t": show ? t : isCur ? "dim" : "slate", "data-first": k === 0 ? "" : null }, show ? ch : "");
            if (!show) { el.dataset.miss = ch; miss.push(el); }
            g.push(el);
            row.append(el);
          });
          P._groups.push(g);
          if (miss.length) P._miss.push(miss);
          box.append(row);
        });
        P._meta = { text: `tile ${c} px` + (c < K.MIN_CELL ? " (under 36)" : ""), bad: c < K.MIN_CELL };
        return box;
      },
    });
    return ph;
  }

  const mid = (level, w, hh) => board(level, w, hh, { solved: 1, guessed: GUESS.slice(0, level === "expert" ? 5 : 4) });

  function finish(mode, w, hh) {
    if (mode === "win") {
      const ph = board("normal", w, hh, { solved: 5, guessed: [], all: true, strikesUsed: 7 });
      ph.querySelector(".kb").style.opacity = ".5";
      return { phone: ph, groups: ph._groups, opts: { juice: "All five, 5 strikes left" } };
    }
    const ph = board("normal", w, hh, { solved: 2, guessed: ["E", "R", "S", "T", "A", "I", "O", "N", "L", "U", "C", "P"], strikesUsed: 12 });
    // the missed words' hidden letters fade in, the current word first
    for (const g of ph._miss) for (const el of g) el.textContent = el.dataset.miss;
    return { phone: ph, groups: ph._miss, opts: { juice: "Out of strikes" } };
  }

  function page() {
    return {
      crumb: "Strikeout",
      title: "Strikeout",
      lede: "Every word shows its first letter at the start, stamped with a small gold notch so it reads as given. The strikes left are big at the top right and turn orange at 4 and red at 2. Solved words sit in gold above the word you are on; the words still to come wait below it with their first letters. Real deals at each level.",
      notes: [
        "<b>New stamp:</b> showing every word’s first letter changes what a player knows, so it needs a new <code>strikeoutRev</code> (today Expert shows nothing and Easy and Normal show scattered letters). The look of the stamp is mocked here; the deal is today’s.",
        "All five words on the board at once is my pick: the player sees the whole job. Today shows one word at a time.",
      ],
      sections: [{ title: "Today beside the new layout", text: "Mid-play: the first word solved, the second being guessed.", rows: K.compareRows("strikeout", "strikeout", mid) }],
      footer: '<a href="finish-strikeout.html">The finish: win and loss</a>',
    };
  }
  window.G = window.G || {};
  window.G.strikeout = { B, board, mid, finish, page };
})();
