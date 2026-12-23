// title: Crowns gallery: the contact sheet
// body: sheet
// sheet.html: today's Easy and Expert (the first half's real stage) on the left, the mockup's eight states beside them,
// at 390×844 and 375×667.
const STATE_NAMES = { easy: "Easy", normal: "Normal", hard: "Hard", expert: "Expert", "hard-zoom": "Hard close-up", "expert-zoom": "Expert close-up", win: "Win", loss: "Loss", grey: "No colour" };
(() => {
  const frames = [];
  const sh = h("div", { class: "sh" }, h("h2", { html: `Crowns · gallery <span>today on the left (first half, stage alone), the mockup on the right</span>` }));
  for (const [w, hh] of [[390, 844], [375, 667]]) {
    sh.append(h("div", { class: "sz" }, `${w}×${hh}`));
    const row = h("div", { class: "row2" });
    for (const lv of ["easy", "expert"]) row.append(h("div", { class: "cell" }, h("div", { class: "lab t" }, `Today · ${STATE_NAMES[lv]}`),
      h("div", { class: "ph", style: { width: w / 2 + "px", height: hh / 2 + "px" } }, h("img", { src: `assets/today/crowns-${lv}-${w}x${hh}.png`, alt: "" }))));
    row.append(h("div", { class: "div" }));
    for (const st of ["easy", "normal", "hard", "expert", "hard-zoom", "expert-zoom", "win", "loss", "grey"]) {
      const f = h("iframe", { src: `crowns.html?s=${st}`, width: w, height: hh, style: { transform: "scale(0.5)" } });
      frames.push(f);
      row.append(h("div", { class: "cell" }, h("div", { class: "lab", html: st === "win" || st === "loss" ? `<b>${STATE_NAMES[st]}</b>` : STATE_NAMES[st] }),
        h("div", { class: "ph", style: { width: w / 2 + "px", height: hh / 2 + "px" } }, f)));
    }
    sh.append(row);
  }
  document.getElementById("app").replaceWith(sh);
  window.__mock = { ready: false, setT() {} };
  Promise.all([
    ...[...document.images].map((i) => new Promise((r) => (i.complete ? r() : (i.onload = i.onerror = r)))),
    ...frames.map((f) => new Promise((r) => { const poll = () => (f.contentWindow && f.contentWindow.__mock && f.contentWindow.__mock.ready ? r() : setTimeout(poll, 50)); poll(); })),
  ]).then(() => setTimeout(() => (window.__mock.ready = true), 150));
})();
