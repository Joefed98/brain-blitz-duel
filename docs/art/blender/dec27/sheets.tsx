// Offline review plates. Run from the repository root with Bun.
import { renderToStaticMarkup as html } from "react-dom/server";
import { readFileSync as read, readdirSync as files, existsSync } from "node:fs";
import { chromium } from "playwright";
import { avatarMarkup } from "@/design/identity/avatars";
import { AVATARS, GEMS } from "@/design/identity/playerCardArt.data";
import { CardPiece, NamePiece } from "@/design/identity/PlayerCard";
import { CARD_CHROME_CSS, CARD_MOTION_CSS } from "@/design/identity/liveArt";
import { PlayerBadge } from "@/components/duel/PlayerBadge";
import { PLAYER_ICON_ART } from "@/components/duel/playerIcons";
import { Icon } from "@/design/components/Icon";
import { JoulesBolt } from "@/components/pass/JoulesBolt";
import { PASS_REWARDS } from "@/lib/pass/rewards";
import badges from "../../badges/badges.json";
const dir = import.meta.dir;
const source = (p: string) => read("src/" + p, "utf8");
const css =
  [
    "design/tokens",
    "design/components",
    "polish-layout/identity",
    "polish-layout/pass",
    "polish-layout/games",
  ]
    .map((p) => source(p + ".css"))
    .join("\n") +
  CARD_CHROME_CSS +
  CARD_MOTION_CSS;
const coin = source("components/app/CoinCounter.tsx")
  .match(/<svg[^]*?<\/svg>/)![0]
  .replaceAll("className", "class");
const path = (p: string) =>
  source("components/" + p + ".tsx").match(/const STAR_PATH = "([^"]+)"/)![1];
const arc = path("results/ArcMeter"),
  fx = path("fx/GameFx");
const img = (p: string) => '<img src="/' + p + '.webp">';
const badge = (s: string) => img("identity/badges/" + s);
let uid = 0;
const avatar = (id: string, opt = {}) =>
  avatarMarkup({ id, colour: -1, gem: null, ...opt }, "v" + ++uid + "-");
const icon = (s: any) => html(<Icon name={s} size={22} />);
function art(id: string, n: number) {
  if (id === "coin") return coin.replaceAll("{size}", '"' + n + '"');
  if (id === "joules") return html(<JoulesBolt size={n} />);
  if (id === "card" || id === "emptyCard") {
    const mark = source("design/identity/card/PlayerCards.tsx")
      .split("const Star =")[1]
      .match(/<path d="([^"]+)"/)![1];
    return (
      '<svg viewBox="0 0 24 24"><path d="' +
      mark +
      '" stroke-linejoin="round" stroke-width="1.4" ' +
      (id === "card"
        ? 'fill="var(--jz-card-acc-gold)" stroke="var(--jz-card-acc-gold)"'
        : 'fill="none" stroke="var(--jz-card-star-off)"') +
      "/></svg>"
    );
  }
  if (id === "empty")
    return art("star", n).replace("data-on", 'style="background:var(--jz-tile-star-off)"');
  if (id === "bronze" || id === "silver")
    return art("star", n).replace("data-level", 'data-metal="' + id + '"');
  if (id === "progress")
    return '<span class="gm-level-star" style="width:' + n + "px;height:" + n + 'px"></span>';
  if (id === "off") return art("star", n).replace("data-on", "");
  if (id === "star")
    return (
      '<span class="jz-stars" style="--star-size:' +
      n +
      'px"><span data-level data-on></span></span>'
    );
  if (id === "daily") return '<span style="font-size:' + n + 'px">★</span>';
  if (id === "arc" || id === "fx")
    return (
      '<svg viewBox="0 0 24 24"><path fill="currentColor" d="' +
      (id === "arc" ? arc : fx) +
      '"/></svg>'
    );
  if (id.startsWith("kit")) return img("shop-art/" + id.slice(3) + "-3x");
  if (id.startsWith("guest"))
    return html(<PlayerBadge look={{ colour: 0, icon: id.slice(5) as any }} name="Joe" size={n} />);
  return id === "#star" ? html(<Icon name="star" size={18} tone="gold" />) : icon(id.slice(1));
}
const box = (a: string, n: number, w = n) =>
  '<div class="box" style="width:' + w + "px;height:" + n + 'px">' + a + "</div>";
const style = `@font-face{font-family:Archivo;src:url(/fonts/archivo-var-latin.woff2)}*{box-sizing:border-box;animation:none!important}body{margin:0;background:#0b0f1c;color:#eef2ff;font:16px Archivo;padding:32px}h1{font-size:32px;margin:10px 0}header{color:#22e4ff;font-weight:800;letter-spacing:2px;font-size:13px}p{color:#b5c6dd;margin:0 0 24px}.grid{display:grid;gap:6px}article,.cell{background:#171d2b;display:flex;align-items:center;justify-content:center;gap:14px;flex-direction:column;padding:14px 4px;border-radius:8px;text-align:center}b{font-size:14px}small{color:#b5c6dd;font-size:13px;display:block;margin-top:4px}.box{display:grid;place-items:center;color:#e2c07a;flex:none;overflow:hidden}.box>img,.box>svg{width:100%!important;height:100%!important;object-fit:contain}.box:has(.jz-icon:not([data-tone="gold"])){color:#b5c6dd}.box>.joules-bolt{color:#c6ff3d}.pair{display:flex;align-items:center;gap:12px}.box>.pcard{width:100%;display:block}.box>.pcard svg{max-width:100%}.cell{gap:10px}.tag{display:flex;flex-direction:column;justify-content:center;text-align:left;padding-left:10px;font-size:18px;font-weight:800}.mini{display:flex;align-items:center;justify-content:center;gap:14px;height:25px}.cap{font-size:16px;font-weight:800;text-align:center;padding:10px;color:#22e4ff}`;
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
const page = await browser.newPage({ reducedMotion: "reduce" });
let doc = "";
await page.route("**/*", async (r) => {
  const url = new URL(r.request().url()).pathname;
  if (url === "/") return r.fulfill({ contentType: "text/html", body: doc });
  const file = url.startsWith("/new/") ? "/tmp" + url : "public" + url;
  if (!existsSync(file)) throw Error(file);
  await r.fulfill({ path: file });
});
async function sheet(
  file: string,
  title: string,
  sub: string,
  content: string,
  cols: string,
  width = 1280,
) {
  doc = `<!doctype html><meta charset=utf-8><style>${css}\n${style}</style><header>JOULZ &nbsp; / &nbsp; 27 DEC &nbsp; + &nbsp; ART REVIEW</header><h1>${title}</h1><p>${sub}</p><div class=grid style="grid-template-columns:${cols}">${content}</div>`;
  await page.setViewportSize({ width, height: 300 });
  await page.goto("http://review.local/");
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all([...document.images].map((i) => i.decode()));
  });
  await page.screenshot({ path: dir + "/" + file + ".png", fullPage: true });
  console.log(file);
}
const pair = (label: string, draw: (n: number) => string, n: number, big: number, detail = "") =>
  "<article><div class=pair>" +
  box(draw(big), big) +
  box(draw(n), n) +
  "</div><b>" +
  label +
  "<small>" +
  detail +
  " · " +
  n +
  " px</small></b></article>";
const marks: any[] = [
  ["coin", "Coin", 14],
  ["joules", "Joules", 14],
  ["star", "Level star", 8],
  ["kitcoin", "Shop coin", 34],
  ["kitjoules", "Level meter", 40],
  ["kitplus", "Plus", 56],
  ["#star", "Star icon", 18],
  ["arc", "Arc", 12],
  ["fx", "Payoff", 18],
  ["daily", "Daily", 18],
  ["card", "Card star", 13],
  ["emptyCard", "Card socket", 13],
  ["empty", "Tile socket", 8],
  ["progress", "Level socket", 14],
  ["off", "Row socket", 12],
  ["bronze", "Legacy bronze", 12],
  ["silver", "Legacy silver", 12],
  ["#tournaments", "Ticket", 22],
  ["#streak", "Freeze", 22],
  ["#rewards", "Title", 22],
];
if (!process.argv.includes("--compare")) {
  await sheet(
    "marks",
    "Balances, stars and rewards",
    "Current   /   132 px study and small slots. Tile uses a 92 px example. The pass also uses the star icon as its fallback.",
    marks.map(([id, label, n]) => pair(label, (x) => art(id, x), n, 132, "Today")).join(""),
    "repeat(5,1fr)",
  );
  await sheet(
    "badges",
    "Badge collection",
    "Current   /   All 54 at 128 px, with a 16 px card test before frame tint. Visibility depends on the player.",
    badges.map((b) => pair(b.name, () => badge(b.slug), 16, 128, b.rarity)).join(""),
    "repeat(6,1fr)",
  );
  await sheet(
    "avatars",
    "The game cast",
    "Current   /   Default paint at 280 px and 14 px inside the ticker ring.",
    AVATARS.map((a) => pair(a.name, () => avatar(a.id), 14, 280, "Default")).join(""),
    "repeat(4,1fr)",
    1460,
  );
  await sheet(
    "guest",
    "Room icons",
    "Current   /   PlayerBadge, first palette colour. The symbol fills 68% of its disc.",
    Object.entries(PLAYER_ICON_ART)
      .map(([id, a]) => pair(a.label, (x) => art("guest" + id, x), 18, 128, "Disc"))
      .join(""),
    "repeat(4,1fr)",
    980,
  );
  const opts = [
    ...GEMS.map((g) => [g.name, { gem: g.id }]),
    ...[
      "chrome",
      "carbon",
      "comic-ink",
      "holographic",
      "wireframe",
      "lightning-core",
      "neon-glow",
    ].map((f) => [f, { finish: "avatar-finish." + f }]),
    ["Neon Captain", { special: "avatar-special-edition.neon-captain-joulz" }],
    ["Neon Bolt", { accessory: "avatar-accessory.neon-bolt" }],
  ];
  await sheet(
    "variants",
    "Paint, gems and equipment",
    "Current   /   Captain Joulz as the reference head for each treatment. Motion held.",
    opts
      .map(([label, opt]) =>
        pair(String(label), () => avatar("captain-joulz", opt), 14, 196, "Inside disc"),
      )
      .join(""),
    "repeat(5,1fr)",
    1380,
  );
  const pass = new Map<string, string[]>();
  for (const { track, level, reward: r } of PASS_REWARDS) {
    const id =
      r.kind === "item"
        ? r.item
        : r.kind === "ticket"
          ? r.ticket
          : r.kind === "title"
            ? r.title
            : r.kind;
    pass.set(id, [...(pass.get(id) ?? []), track[0].toUpperCase() + level]);
  }
  let cards = "";
  for (const [id, levels] of pass) {
    const glyph =
      id === "coins"
        ? "kitcoin"
        : id === "freeze"
          ? "#streak"
          : id.startsWith("ticket")
            ? "#tournaments"
            : !id.includes(".")
              ? "#rewards"
              : "";
    const draw = () =>
      id.startsWith("frame.") || id.startsWith("card-art.")
        ? html(<CardPiece id={id} />)
        : id.startsWith("name-colour.")
          ? html(<NamePiece id={id} name="Joe" />)
          : glyph
            ? art(glyph, 22)
            : img("shop/" + id);
    cards +=
      "<article>" +
      box(draw(), 156, 210) +
      box(
        draw(),
        glyph ? (glyph === "kitcoin" ? 40 : 22) : 48,
        glyph ? (glyph === "kitcoin" ? 40 : 22) : 88,
      ) +
      "<b>" +
      id +
      "<small>" +
      levels.join("  ") +
      "</small></b></article>";
  }
  await sheet(
    "pass",
    "Neon Circuit   /   Both tracks",
    "Current   /   F free, P premium. Shared pictures grouped by tier. Study above a 48 px phone slot or native glyph.",
    cards,
    "repeat(4,minmax(0,1fr))",
  );
  await sheet(
    "shop",
    "Shop pictures",
    "Current   /   All stills, fitted to 188 px and a 64 × 40 collection slot. Live card and name pieces are on the pass sheet.",
    files("public/shop")
      .filter((f) => f.endsWith(".webp"))
      .map(
        (f) =>
          "<article>" +
          box(img("shop/" + f.slice(0, -5)), 188) +
          box(img("shop/" + f.slice(0, -5)), 40, 64) +
          "<b>" +
          f.slice(0, -5) +
          "</b></article>",
      )
      .join(""),
    "repeat(5,minmax(0,1fr))",
    1470,
  );
  // Optional self-contained atlas. Keep this large file out of the source tree.
  if (process.env.ATLAS) {
    const data = (file: string) => "data:image/webp;base64," + read(file).toString("base64");
    const assets = read(dir + "/assets.csv", "utf8")
      .trim()
      .split("\n")
      .slice(1)
      .map((row) => row.replaceAll('"', "").split(","));
    const group = (label: string, body: string, wide = false) =>
      "<details><summary>" +
      label +
      '</summary><div class=grid style="grid-template-columns:repeat(auto-fit,minmax(' +
      (wide ? 650 : 340) +
      'px,1fr))">' +
      body +
      "</div></details>";
    const embed = (text: string) =>
      text.replace(
        /(src|href)="\/([\w./-]+\.webp)(?:\?[^"]*)?"/g,
        (_, attr, file) => attr + '="' + data("public/" + file) + '"',
      );
    let body = group(
      "01   /   Balances, stars and reward marks",
      marks.map(([id, label, n]) => pair(label, (x) => art(id, x), n, 132, "Study")).join("") +
        Object.entries(PLAYER_ICON_ART)
          .map(([id, a]) => pair(a.label, (x) => art("guest" + id, x), 18, 128, "Guest"))
          .join(""),
    );
    body += group(
      "02   /   Badges",
      badges.map((b) => pair(b.name, () => badge(b.slug), 16, 128, b.rarity)).join(""),
    );
    body += group("03   /   Pass by item and level", cards, true);
    for (const folder of [
      "shop",
      "shop-art",
      "looks",
      "identity/awards",
      "identity/emblems",
      "identity/medals",
      "identity/trophies",
      "identity/podium",
      "identity/captain",
      "nav",
    ]) {
      const rows = assets.filter(
        ([f]) => f.startsWith("public/" + folder + "/") && f.endsWith(".webp"),
      );
      const dims: Record<string, number> = {
        "shop-art": 34,
        looks: 48,
        "identity/awards": 36,
        "identity/emblems": 16,
        "identity/medals": 22,
        "identity/trophies": 44,
        "identity/podium": 56,
        "identity/captain": 72,
        nav: 28,
      };
      body += group(
        folder + "   /   " + rows.length,
        rows
          .map(([f, w, h]) => {
            const a = '<img loading="lazy" src="/' + f.slice(7) + '">';
            const n = f.includes("/joules-")
              ? 40
              : f.includes("/plus-")
                ? 56
                : (dims[folder] ?? 40);
            return (
              "<article>" +
              box(a, Number(h), Number(w)) +
              box(a, n, folder === "shop" ? 64 : n) +
              "<b>" +
              f.split("/").pop() +
              " · " +
              w +
              " × " +
              h +
              "</b></article>"
            );
          })
          .join(""),
        true,
      );
    }
    body +=
      "<h2>Account avatars</h2><p>Default paint, ten gems and seven finishes. Each head is shown at 280 and 14 px.</p>";
    for (const a of AVATARS)
      body += group(
        a.name,
        [["Default", {}], ...opts.slice(0, 17)]
          .map(([label, opt]) => pair(String(label), () => avatar(a.id, opt), 14, 280, a.name))
          .join(""),
      );
    body += group(
      "Neon edition and accessory",
      opts
        .slice(-2)
        .map(([label, opt]) =>
          pair(String(label), () => avatar("captain-joulz", opt), 14, 280, "Captain"),
        )
        .join(""),
    );
    const font = read("public/fonts/archivo-var-latin.woff2").toString("base64");
    await Bun.write(
      process.env.ATLAS,
      '<!doctype html><meta charset="utf-8"><title>Joulz · Current art</title><style>' +
        css +
        style.replace("/fonts/archivo-var-latin.woff2", "data:font/woff2;base64," + font) +
        "summary{cursor:pointer;padding:16px;background:#171d2b;margin:6px 0;font-weight:700}summary:hover{color:#22e4ff}article{overflow:auto}.grid{align-items:start}</style><header>JOULZ / DECEMBER</header><h1>Current art</h1><p>Open a group. At 100% zoom each raster source appears at native resolution above its slot sample. Vectors and pass composites use study sizes. Scroll wide images horizontally.</p>" +
        embed(body),
    );
  }
}
if (!process.argv.includes("--compare")) {
  const extras = Object.entries({
    awards: 36,
    emblems: 16,
    trophies: 44,
    medals: 22,
    podium: 56,
    captain: 72,
  }).flatMap(([folder, size]) =>
    files("public/identity/" + folder).map((f) =>
      pair(
        folder + " / " + f.slice(0, -5),
        () => img("identity/" + folder + "/" + f.slice(0, -5)),
        size,
        168,
        "Study",
      ),
    ),
  );
  await sheet(
    "awards",
    "Other rewards and the host",
    "Current   /   Art isolated from layout. Reference boxes for the podium, rank shields, Captain and prizes.",
    extras.join(""),
    "repeat(5,1fr)",
    1460,
  );
}
if (!process.argv.includes("--today")) {
  async function compare(
    file: string,
    title: string,
    names: string[],
    sub: string,
    rows: any[],
    big: number,
  ) {
    let content = ["", "Today", ...names]
      .map((label) => "<div class=cap>" + label + "</div>")
      .join("");
    for (const [id, label, detail, small] of rows) {
      content += "<div class=tag>" + label + "<small>" + detail + "</small></div>";
      for (const variant of ["", "A", "B"]) {
        const draw = (n: number) =>
          variant
            ? '<img src="/new/' + variant + id + '.png">'
            : file === "pins"
              ? badge(id)
              : file === "cast"
                ? avatar(id)
                : art(
                    (
                      { ticket: "#tournaments", freeze: "#streak", title: "#rewards" } as Record<
                        string,
                        string
                      >
                    )[id] ?? id,
                    n,
                  );
        content +=
          "<div class=cell>" +
          box(draw(big), big) +
          "<div class=mini>" +
          small.map((n: number) => box(draw(n), n)).join("") +
          (file === "pins"
            ? '<div style="filter:grayscale(1)">' + box(draw(16), 16) + "</div>"
            : "") +
          "</div></div>";
      }
    }
    await sheet(file, title, sub, content, "158px repeat(3,1fr)", 1180);
  }
  await compare(
    "mint",
    "Currencies and stars",
    ["A   /   Struck gold", "B   /   Dark enamel"],
    "240 px study   /   Read the small row at 100% zoom. Each begins at its smallest test size.",
    [
      ["coin", "Joulz", "14 · 16 · 18 · 22 px", [14, 16, 18, 22]],
      ["joules", "Joules", "14 · 16 · 18 · 24 px", [14, 16, 18, 24]],
      ["star", "Earned star", "8 · 12 · 16 · 18 px", [8, 12, 16, 18]],
    ],
    240,
  );
  await compare(
    "pins",
    "Competitive badges",
    ["A   /   Winged shields", "B   /   Ribbon medals"],
    "Same five achievements   /   184 px study, 16 px, then the 16 px neutral card tint. Wings increase from zero to four.",
    ["first-win", "hot-streak", "podium-regular", "giant-slayer", "lightning-strikes"].map((id) => {
      const b = badges.find((x) => x.slug === id)!;
      return [id, b.rarity, b.name, [16]];
    }),
    184,
  );
  await compare(
    "cast",
    "Faces in the room",
    ["A   /   Race crew", "B   /   Pocket crew"],
    "280 px study   /   14 px inside the ticker ring, 16 px inside chat, 26 px inside a leaderboard disc.",
    ["captain-joulz", "moon-climb", "coral-pop", "spacewalk"].map((id) => [
      id,
      AVATARS.find((a) => a.id === id)!.name,
      "14 · 16 · 26 px",
      [14, 16, 26],
    ]),
    280,
  );
  await compare(
    "prizes",
    "Pass reward symbols",
    ["A   /   Warm metal", "B   /   Cold glass"],
    "192 px study   /   Existing 22 px reward slots. Both ticket kinds share one symbol. Title names stay as text.",
    [
      ["ticket", "Ticket", "Score Attack or Cup", [22]],
      ["freeze", "Streak freeze", "Consumable", [22]],
      ["title", "Title", "Neon Rider or Circuit Breaker", [22]],
    ],
    192,
  );
}
if (!process.argv.includes("--today")) {
  for (const [width, height] of [
    [375, 667],
    [390, 844],
  ]) {
    const row = (text: string, images: string[]) =>
      "<section><b>" + text + "</b>" + images.join("") + "</section>";
    const block = (v: string) => {
      const render = (id: string, n: number, old: string) =>
        box(v ? '<img src="/new/' + v + id + '.png">' : old, n);
      return (
        "<main><strong>" +
        { A: "A", B: "B", "": "Today" }[v] +
        "</strong>" +
        row(
          "Balance",
          ["coin", "joules", "star"].map((id) => render(id, 16, art(id, 16))),
        ) +
        row(
          "Pass",
          ["coin", "joules"]
            .map((id) => render(id, 40, art("kit" + id, 40)))
            .concat(
              ["ticket", "freeze", "title"].map((id, i) =>
                render(id, 22, icon(["tournaments", "streak", "rewards"][i])),
              ),
            ),
        ) +
        row(
          "Pin",
          ["first-win", "hot-streak", "podium-regular", "giant-slayer", "lightning-strikes"].map(
            (id) => render(id, 16, badge(id)),
          ),
        ) +
        row(
          "Ticker",
          ["captain-joulz", "moon-climb", "coral-pop", "spacewalk"].map(
            (id) => '<span class="rim">' + render(id, 14, avatar(id)) + "</span>",
          ),
        ) +
        row(
          "Tile",
          [8, 12, 14, 16, 18].map((n) => render("star", n, art("star", n))),
        ) +
        "</main>"
      );
    };
    doc = `<!doctype html><meta charset=utf-8><style>${css}\n${style}body{height:${height}px;padding:14px;display:flex;flex-direction:column;gap:9px}main{border-radius:10px;display:flex;flex:1;flex-direction:column;justify-content:space-evenly;background:#171d2b;padding:4px 14px}strong{color:#22e4ff}section{display:flex;align-items:center;gap:14px}section b{width:70px;color:#b5c6dd;font-size:13px}.rim{border-radius:50%;background:#8f9bbf;padding:2px}.rim>*{border-radius:50%}</style><header>JOULZ &nbsp; / &nbsp; 1× &nbsp; / &nbsp; ${width} × ${height}</header>${["", "A", "B"].map(block).join("")}`;
    await page.setViewportSize({ width, height });
    await page.goto("http://review.local/");
    await page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all([...document.images].map((i) => i.decode()));
      if (document.body.scrollHeight > innerHeight || document.body.scrollWidth > innerWidth)
        throw Error("Overflow");
    });
    await page.screenshot({ path: dir + "/small-" + width + ".png" });
  }
}
await browser.close();
