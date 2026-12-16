const buttons = [...document.querySelectorAll("button[data-frame]")];
function choose(key) {
  buttons.forEach((b) =>
    b.setAttribute("aria-pressed", String(key === b.dataset.frame)),
  );
  document
    .querySelectorAll("[data-view]")
    .forEach((d) => (d.hidden = d.dataset.view !== key));
}
buttons.forEach((b) => (b.onclick = () => choose(b.dataset.frame)));
choose("390normal");
