/* Pattern galleries round 2: the page.
   index.html                       every game: Joe's note, the pick, today (Easy, Normal, Expert) | upgrade (+ Win, Loss)
   index.html?game=<id>             one game
   ?solo=1&game=<id>&state=<s>      one upgrade phone filling the window (checks)
   ?pair=1&game=<id>&state=<s>&w=&h= today beside the upgrade at one phone size (the round-2 pictures)
   ?sheet=1&game=<id>               the game's gallery image: today on the left, the upgrade beside it, both phone sizes
   &freeze=<0..1> stops the finishes at that point of their 4 s cycle. Each game's file sets GAMES[id].text = { joe,
   pick, stamp, notes: { easy, normal, expert, win, loss } }. */
(function () {
  "use strict";
  const { H, GAMES, LEVEL_NAME, freezeAt, restart } = window.PG;
  const ORDER = ["gridlock", "tessellate", "pipeline", "chroma", "skid", "heave", "lightbender", "topsy"];
  const STATES = ["easy", "normal", "expert", "win", "loss"];
  const TODAY_LEVELS = ["easy", "normal", "expert"];
  const params = new URLSearchParams(location.search);
  const freeze = params.get("freeze");
  const later = (fn) => setTimeout(fn, 150);

  const levelOf = (id, st) => (st === "win" || st === "loss" ? GAMES[id].endLevel : st);
  function today(id, level, W, H_) {
    const d = H("div", "today");
    d.style.width = W + "px"; d.style.height = H_ + "px";
    const img = document.createElement("img");
    img.src = `assets/today/${id}-${level}-${W === 375 ? 375 : 390}.jpg`;
    img.alt = `Today's ${GAMES[id].name}, ${LEVEL_NAME[level]}, from the December audit`;
    d.append(img);
    return d;
  }
  const label = (st) => (st === "win" ? "Win" : st === "loss" ? "Loss" : LEVEL_NAME[st]);

  if (params.get("solo")) {
    document.body.classList.add("solo");
    const el = window.PG.phone(params.get("game"), params.get("state") || "normal", innerWidth, innerHeight);
    document.body.innerHTML = ""; document.body.append(el);
    if (freeze !== null) later(() => freezeAt(Number(freeze)));
    return;
  }

  if (params.get("pair")) {
    const id = params.get("game"), st = params.get("state"), W = Number(params.get("w")), H_ = Number(params.get("h"));
    const lv = levelOf(id, st);
    document.body.className = "pic solo";
    document.body.innerHTML = "";
    const p = H("div", "pair");
    const a = H("div", "side"), b = H("div", "side");
    const end = st === "win" || st === "loss";
    a.append(H("div", "tag", `Today · ${LEVEL_NAME[lv]}${end ? " (no finish today)" : ""}`), today(id, lv, W, H_));
    b.append(H("div", "tag", `<b>Upgrade</b> · ${label(st)}`), window.PG.phone(id, st, W, H_));
    p.append(a, b);
    document.body.append(p);
    if (freeze !== null) later(() => freezeAt(Number(freeze)));
    return;
  }

  function row(id, W, H_) {
    const r = H("div", "r2row");
    for (const lv of TODAY_LEVELS) {
      const c = H("div", "cell");
      c.append(H("div", "lab t", `Today · ${LEVEL_NAME[lv]}`));
      const z = H("div", "zoom"); z.append(today(id, lv, W, H_)); c.append(z);
      r.append(c);
    }
    r.append(H("div", "div"));
    for (const st of STATES) {
      const c = H("div", "cell");
      c.append(H("div", "lab", st === "win" || st === "loss" ? `<em>${label(st)}</em>` : label(st)));
      const z = H("div", "zoom"); z.append(window.PG.phone(id, st, W, H_)); c.append(z);
      if (!document.body.classList.contains("sheet")) c.append(H("div", "note", GAMES[id].text?.notes?.[st] ?? ""));
      r.append(c);
    }
    return r;
  }

  if (params.get("sheet")) {
    const id = params.get("game");
    document.body.className = "sheet";
    document.body.innerHTML = "";
    document.body.append(H("h2", "", `${GAMES[id].name} · round 2 <span style="color:var(--jz-text-3);font-size:15px">today on the left, the upgrade on the right</span>`));
    for (const [W, H_] of [[390, 844], [375, 667]]) {
      document.body.append(H("div", "sz", `${W}×${H_}`));
      document.body.append(row(id, W, H_));
    }
    if (freeze !== null) later(() => freezeAt(Number(freeze)));
    return;
  }

  const root = document.getElementById("gallery");
  const only = params.get("game");
  const nav = H("nav", "");
  for (const id of ORDER) { const a = H("a", "", GAMES[id].name); a.href = `?game=${id}`; nav.append(a); }
  if (only) { const a = H("a", "", "All eight"); a.href = "index.html"; nav.prepend(a); }
  root.append(nav);
  for (const id of only ? [only] : ORDER) {
    const g = GAMES[id], t = g.text ?? {};
    const sec = H("section", "");
    sec.id = id;
    sec.append(H("h2", "", `${g.name} <small>Pattern</small>${t.stamp ? ' <span class="stamp">new stamp</span>' : ""}`));
    if (t.joe) sec.append(H("p", "pick", `<b>Joe:</b> ${t.joe}`));
    if (t.pick) sec.append(H("p", "pick", t.pick));
    sec.append(row(id, 375, 667));
    const rb = H("button", "replay", "Replay the finishes");
    rb.type = "button"; rb.onclick = () => restart(sec);
    sec.append(rb);
    root.append(sec);
  }
})();
