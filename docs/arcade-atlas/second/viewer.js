const $ = (s) => document.querySelector(s),
  main = $("main"),
  abc = "ABCD";
const modes = ["Populated", "Expert"],
  sizes = [390, 375],
  heights = [844, 667];
let size = 0,
  mode = 0,
  frame = 0;
const order = (j) =>
  [...games].sort(
    (a, b) => b.score[j] - a.score[j] || a.title.localeCompare(b.title),
  );
const ranks = Array.from(abc, (_, j) => order(j));
const foot =
  '<p class="note"><small>A repeats the gallery reference. Approval is unconfirmed for Crazy Golf, Cue Ball and Curl Champ. B shows the integrated Normal or Expert build and can show an opening position. C retains the original study. D uses B’s header with an illustrative scene. Counters, poses and deals can differ. The drawings and loops are visual studies, without replay or hardware validation.</small></p>';
$("#jump").innerHTML =
  '<option value="">Jump to game</option>' +
  games
    .map((d) => '<option value="' + d.g + '">' + d.title + "</option>")
    .join("");
$("#jump").onchange = (e) => (location.hash = e.target.value);
function render() {
  cancelAnimationFrame(frame);
  let hash = location.hash.slice(1),
    i = games.findIndex((d) => d.g === hash),
    d = games[i];
  $("#jump").value = d ? hash : "";
  if (!d) {
    const list = hash === "ranks";
    let html =
      '<div class="eyebrow">Art direction &nbsp; / &nbsp; Round two</div><h1>' +
      (list ? "Independent rankings" : "The arcade at phone size") +
      "</h1>";
    if (list) {
      html +=
        '<p>Four independent orders, scored out of 100. I put readability and fidelity to play first, then character, colour and finish. Ties sort alphabetically. Select a name for the four-way comparison.</p><div class="table"><table><tr><th>#</th><th>A · Reference</th><th>B · Integrated</th><th>C · First</th><th>D · Second</th></tr>' +
        games
          .map(
            (_, n) =>
              "<tr><td>" +
              (n + 1) +
              "</td>" +
              ranks
                .map(
                  (r, j) =>
                    '<td><a href="#' +
                    r[n].g +
                    '">' +
                    r[n].title +
                    " <span>" +
                    r[n].score[j] +
                    "</span></a></td>",
                )
                .join("") +
              "</tr>",
          )
          .join("") +
        "</table></div>";
    } else {
      html +=
        '<p>32 games, four treatments and two screen sizes. Start with the five strongest revisions below. Open a game to compare the art, switch to Expert or play a motion study.</p><div class="grid shelf">' +
        ranks[3]
          .slice(0, 5)
          .map(
            (d) =>
              '<a href="#' +
              d.g +
              '"><img src="' +
              d.g +
              '-normal-390.png" alt="">' +
              d.title +
              "<br><small>" +
              d.name +
              "</small></a>",
          )
          .join("") +
        "</div><h2>My picks</h2><p>17 revisions · 9 integrated games · 5 references · 1 first concept. I would revisit both proposals for Meteor, Gemstone, Rally and Iron Wall.</p>";
      for (let cat of new Set(games.map((d) => d.cat))) {
        html +=
          "<h2>" +
          cat +
          "</h2><table><tr><th>Game</th><th>A</th><th>B</th><th>C</th><th>D</th><th>Pick</th></tr>" +
          games
            .filter((d) => d.cat === cat)
            .map(
              (d) =>
                '<tr><td><a href="#' +
                d.g +
                '">' +
                d.title +
                (d.alt.length ? " <small>▶ Motion</small>" : "") +
                "</a></td>" +
                d.score
                  .map(
                    (n, j) =>
                      '<td class="' +
                      (abc[j] === d.pick ? "win" : "") +
                      '">' +
                      n +
                      "</td>",
                  )
                  .join("") +
                "<td>" +
                d.pick +
                "</td></tr>",
            )
            .join("") +
          "</table>";
      }
    }
    main.innerHTML = html + foot;
    return;
  }
  const w = sizes[size],
    h = heights[size],
    state = mode ? "expert" : "normal";
  const source = (j) =>
    j === 3
      ? d.g + "-" + state + "-" + w + ".png"
      : "../images/" +
        d.g +
        "/" +
        ["a", "b" + state, "c" + state][j] +
        "-" +
        w +
        ".webp";
  function group(name, items, num) {
    return (
      "<nav>" +
      items
        .map(
          (x, j) =>
            "<button data-" +
            name +
            '="' +
            j +
            '" aria-pressed="' +
            (j === num) +
            '">' +
            x +
            "</button>",
        )
        .join("") +
      "</nav>"
    );
  }
  let labels = [d.ref, "Integrated", "First", "Second"];
  main.innerHTML =
    '<div class="eyebrow">' +
    d.cat +
    " / " +
    d.name +
    "</div><h1>" +
    d.title +
    '</h1><p><b class="win">Pick ' +
    d.pick +
    ".</b> " +
    d.why +
    '</p><div class="row">' +
    group("size", ["390 × 844", "375 × 667"], size) +
    group("mode", modes, mode) +
    (d.alt.length ? '<button id="motion">Motion ↓</button>' : "") +
    '</div><div class="grid">' +
    labels
      .map(
        (l, j) =>
          '<figure class="' +
          (abc[j] === d.pick ? "win" : "") +
          '"><figcaption>' +
          abc[j] +
          " · " +
          l +
          "<span>" +
          d.score[j] +
          '</span></figcaption><a target="_blank" href="' +
          source(j) +
          '"><img width="' +
          w +
          '" style="aspect-ratio:' +
          w +
          "/" +
          h +
          '" alt="' +
          d.title +
          " " +
          l +
          '" src="' +
          source(j) +
          '"></a></figure>',
      )
      .join("") +
    '</div><div id="studio"></div><div class="row"><a href="#' +
    games[(i + 31) % 32].g +
    '">← ' +
    games[(i + 31) % 32].title +
    '</a> &nbsp; / &nbsp; <a href="#' +
    games[(i + 1) % 32].g +
    '">' +
    games[(i + 1) % 32].title +
    " →</a></div>" +
    foot;
  document.querySelectorAll("[data-size]").forEach(
    (el) =>
      (el.onclick = () => {
        size = +el.dataset.size;
        render();
      }),
  );
  document.querySelectorAll("[data-mode]").forEach(
    (el) =>
      (el.onclick = () => {
        mode = +el.dataset.mode;
        render();
      }),
  );
  if (!d.alt.length) return;
  $("#studio").innerHTML =
    '<div class="player"><canvas width="' +
    w +
    '" height="' +
    h +
    '" aria-label="' +
    d.title +
    ' motion"></canvas><section><div class="eyebrow">' +
    w +
    " × " +
    h +
    " / " +
    modes[mode] +
    "</div><h2>Motion study</h2><p>" +
    d.alt[1] +
    "</p>" +
    group("variant", [d.name, d.alt[0]], 0) +
    '<input type="range" aria-label="Motion position" min="0" max="1000" value="0"><div class="row"><button disabled class="go" id="play">Play</button><button id="reset">Reset</button><a href="' +
    d.g +
    "-alternate-" +
    w +
    '.png" target="_blank">Normal alternate ↗</a></div></section></div>';
  $("#motion").onclick = () => $("#studio").scrollIntoView({ block: "center" });
  let img = new Image(),
    ctx = $("canvas").getContext("2d"),
    slide = $("input"),
    play = $("#play"),
    alt = false,
    playing = false,
    at = 0;
  function paint() {
    if (img.naturalWidth)
      drawStudy(ctx, img, d.g, w, h, !!mode, alt, slide.value / 1000);
  }
  function stop() {
    cancelAnimationFrame(frame);
    playing = false;
    play.textContent = "Play";
  }
  function tick(now) {
    slide.value = ((now - at) % 3000) / 3;
    paint();
    frame = requestAnimationFrame(tick);
  }
  play.onclick = () => {
    if (playing) {
      stop();
      return;
    }
    playing = true;
    play.textContent = "Pause";
    at = performance.now() - 3 * slide.value;
    frame = requestAnimationFrame(tick);
  };
  $("#reset").onclick = () => {
    stop();
    slide.value = 0;
    paint();
  };
  slide.oninput = () => {
    stop();
    paint();
  };
  document.querySelectorAll("[data-variant]").forEach(
    (el) =>
      (el.onclick = () => {
        alt = !!+el.dataset.variant;
        document
          .querySelectorAll("[data-variant]")
          .forEach((b) => b.setAttribute("aria-pressed", b === el));
        paint();
      }),
  );
  img.onload = () => {
    play.disabled = false;
    paint();
  };
  img.src = source(1);
}
window.onhashchange = () => {
  render();
  scrollTo(0, 0);
};
render();
