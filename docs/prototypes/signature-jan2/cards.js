const rank = (i) => "A23456789TJQK"[i % 13];
function card(x, y, i, w = 48, h = 68, dim = false, selected = false) {
  box(x - w / 2, y - h / 2, w, h, selected ? gold : dim ? "#92ada0" : "#fff9e9", 4);
  let suit = Math.floor(i / 13),
    color = suit % 2 ? "#c32936" : ink;
  label(rank(i) === "T" ? "10" : rank(i), x, y - h / 2 + 13, 19, color);
  if (w === 40) label("♣♥♠♦"[suit], x + 12, y - h / 2 + 12, 11, color);
  if (h >= 41) label("♣♥♠♦"[suit], x, y + h / 2 - 14, 20, color);
}
function felt() {
  box(0, 0, 360, 480, "#073c32");
}
