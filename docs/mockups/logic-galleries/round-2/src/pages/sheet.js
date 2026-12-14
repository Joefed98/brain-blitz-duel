// title: Logic galleries round 2: one game's gallery
// body: sheet
// sheet.html?g=<game>: today's Easy, Normal and Expert (Dec 2026 audit, PR 704) on the left, the round-2 upgrade's Easy,
// Normal, Expert, Win and Loss beside them, at 390×844 and 375×667.
const NAMES = { shikaku: "Shikaku", flood: "Colour Flood", mosaic: "Mosaic", lamplighter: "Lamplighter", tents: "Tents and Trees", islandlink: "Island Link", loopline: "Loopline", regions: "Regions", trail: "Trail", polypotions: "Polypotions", safecracker: "Safe Cracker", minefield: "Minefield", hanoi: "Hanoi", boxsix: "Box Six" };
const STATE_NAMES = { easy: "Easy", normal: "Normal", expert: "Expert", win: "Win", loss: "Loss" };
function phoneToday(g, lv, w, hh, scale = 1) {
  return h("div", { class: "ph", style: { width: w * scale + "px", height: hh * scale + "px" } },
    h("img", { src: `assets/today/${g}-${lv}-${w === 375 ? 375 : 390}.jpg`, alt: `Today's ${NAMES[g]}, ${lv}` }));
}
(() => {
  const g = Q.get("g");
  const frames = [];
  const sh = h("div", { class: "sh" }, h("h2", { html: `${NAMES[g]} · round 2 <span>today on the left, the upgrade on the right</span>` }));
  for (const [w, hh] of [[390, 844], [375, 667]]) {
    sh.append(h("div", { class: "sz" }, `${w}×${hh}`));
    const row = h("div", { class: "row2" });
    for (const lv of ["easy", "normal", "expert"]) row.append(h("div", { class: "cell" }, h("div", { class: "lab t" }, `Today · ${STATE_NAMES[lv]}`), phoneToday(g, lv, w, hh, 0.5)));
    row.append(h("div", { class: "div" }));
    for (const st of ["easy", "normal", "expert", "win", "loss"]) {
      const f = h("iframe", { src: `${g}.html?s=${st}`, width: w, height: hh, style: { transform: "scale(0.5)" } });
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
