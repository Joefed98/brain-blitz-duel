// title: Crowns gallery: today beside the mockup
// body: pic
// pair.html?s=<state>&w=<375|390>&h=<667|844>: today (the first half's real stage, shot from today.html) at one phone
// size beside the mockup at the same size. Easy pairs with today's Easy; Expert and its close-up with today's Expert.
const STATE_NAMES = { easy: "Easy", normal: "Normal", hard: "Hard", expert: "Expert", "hard-zoom": "Hard close-up", "expert-zoom": "Expert close-up", win: "Win", loss: "Loss", grey: "Normal, no colour" };
const todayOf = (st) => (st.startsWith("expert") || st.startsWith("hard") ? "expert" : "easy");
(() => {
  const st = Q.get("s") || "easy", w = +Q.get("w") || 390, hh = +Q.get("h") || 844;
  const lv = todayOf(st);
  const f = h("iframe", { src: `crowns.html?s=${st}`, width: w, height: hh });
  document.getElementById("app").replaceWith(h("div", { class: "pr" },
    h("div", { class: "side" }, h("div", { class: "tag" }, `Today · ${STATE_NAMES[lv]}${st === "win" || st === "loss" ? " (no finish today)" : ""}`),
      h("div", { class: "ph", style: { width: w + "px", height: hh + "px" } }, h("img", { src: `assets/today/crowns-${lv}-${w}x${hh}.png`, alt: `Today's Crowns, ${lv}` }))),
    h("div", { class: "side" }, h("div", { class: "tag", html: `<b>Mockup</b> · ${STATE_NAMES[st]}` }), h("div", { class: "ph", style: { width: w + "px", height: hh + "px" } }, f)),
  ));
  window.__mock = { ready: false, setT() {} };
  Promise.all([
    ...[...document.images].map((i) => new Promise((r) => (i.complete ? r() : (i.onload = i.onerror = r)))),
    new Promise((r) => { const poll = () => (f.contentWindow && f.contentWindow.__mock && f.contentWindow.__mock.ready ? r() : setTimeout(poll, 50)); poll(); }),
  ]).then(() => setTimeout(() => (window.__mock.ready = true), 120));
})();
