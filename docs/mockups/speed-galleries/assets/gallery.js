/* Draws a game's gallery: today (the PR 704 audit crop) beside the proposal, then the finishes and levels.
   Every phone screen is shown at its real size, 375x667 and 390x844, in an iframe of the phone page. */
(function () {
  const id = document.body.dataset.game, g = GAMES[id];
  document.title = `${g.title}: Speed gallery`;
  const groups = [];
  for (const sc of g.screens) { let gr = groups.find((x) => x.name === sc.group); if (!gr) groups.push((gr = { name: sc.group, list: [] })); gr.list.push(sc); }
  const card = (sc) => `<figure class="card"><figcaption>${sc.cap}</figcaption><div class="pair">
      <div><iframe src="phones/${id}.html?${sc.q}" width="375" height="667" title="${sc.cap}, 375 by 667"></iframe><span>375 × 667</span></div>
      <div><iframe src="phones/${id}.html?${sc.q}" width="390" height="844" title="${sc.cap}, 390 by 844"></iframe><span>390 × 844</span></div></div></figure>`;
  document.querySelector("main").innerHTML = `
    <p class="crumb"><a href="index.html">Speed galleries</a></p>
    <h1>${g.title}</h1>
    <ul class="plan">${g.plan.map((p) => `<li>${p}</li>`).join("")}</ul>
    ${g.note ? `<p class="note">${g.note}</p>` : ""}
    <section><h2>Today beside the proposal</h2><div class="row">
      <figure class="card today"><figcaption>Today, from the Dec 2026 audit (PR 704): every level, 390 × 844 above, 375 × 667 below</figcaption>
        <img src="assets/today/${id}.jpg" alt="Today's ${g.title} at every level, from the audit contact sheet"></figure>
      ${card(groups[0].list[0])}</div></section>
    ${groups.map((gr, i) => `<section><h2>${gr.name}</h2><div class="row">${(i === 0 ? gr.list.slice(1) : gr.list).map(card).join("")}</div></section>`).join("")}`;
})();
