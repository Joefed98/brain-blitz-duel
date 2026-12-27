// Review index only. Run at the project root.
import ts from "typescript";
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync, statSync } from "node:fs";
import { PASS_REWARDS } from "@/lib/pass/rewards";
import imageSize from "buffer-image-size";
const root = import.meta.dir;
const list = (...paths: string[]) =>
  execFileSync("git", ["ls-files", ...paths], { encoding: "utf8" })
    .trim()
    .split("\n");
const quote = (s: string) => '"' + s.replaceAll('"', '""') + '"';
function save(name: string, rows: string[][]) {
  writeFileSync(
    root + "/" + name + ".csv",
    rows.map((r) => r.map(quote).join(",")).join("\n") + "\n",
  );
}
let sites = [["Source", "Line", "Renderer", "Size / layout inputs", "Reference"]];
const names = new Set(
  "Coin CoinCounter JoulesBolt JoulesLine RatedJoulesLine KitArt Stars FxStars ResultPayoff ArcMeter RaceLanes NewBestMoment GameTile LevelStar ConstellationMarks Star Badge BadgeMoment BadgeCollection YouBadges ProfileBadges PlayerBadge PlayerIconSvg PlayerDisc PlayerChip PlayerBand PlayerPlate Avatar AvatarButton MyMiniCard PlayerCard MiniCard MiniPlayerCard FullCard StepCard RankEmblem PassJoulesBolt ConstellationMarks FeedFace FrameMe RoomPlayerName RoomMiniCard RoomFullCard RoomPlate RoomCardSheet Nameplate NameplateStrip PlayerCardSheet CardInBox CardSlot OpenedCard PodiumCards FriendFace FriendBadge SeatDisc RowChip CardPiece NamePiece RewardArt RewardGlyph ShopArt LitArt ShopConfirmBody Emblem Trophy Medal MedalArt Captain SeasonEmblem TierEmblem Ring Pin PlayerAvatar CardPreview PassLevelNotice PassHomeCard PassScreen ProfileCard PlayerBanner".split(
    " ",
  ),
);
for (const file of list("src").filter(
  (f) =>
    (/\.tsx$/.test(f) && !f.includes("puzzles/")) ||
    /\/(paintCard|avatars|shareResult|rewardArt|trophyArt)\.ts$/.test(f),
)) {
  const raw = readFileSync(file, "utf8");
  const src = ts.createSourceFile(file, raw, ts.ScriptTarget.Latest, true);
  const add = (n: ts.Node, name: string, size: string) =>
    sites.push([
      file,
      String(src.getLineAndCharacterOfPosition(n.getStart()).line + 1),
      name,
      size,
      n.getText().replace(/\s+/g, " ").slice(0, 220),
    ]);
  function visit(n: ts.Node) {
    if (ts.isJsxOpeningElement(n) || ts.isJsxSelfClosingElement(n)) {
      const tag = n.tagName.getText(),
        text = n.getText();
      if (
        names.has(tag) ||
        (tag === "Icon" && /name="star"|name="(streak|rewards|tournaments)"/.test(text)) ||
        /fd-badge|data-arc-star|gm-level-star|jz-daily-star|jzcard-mark|data-card-badge=|data-award-art|FOUNDING_BADGE_URL|badgeArtUrl\(|badgeRender\(/.test(
          text,
        )
      ) {
        add(
          n,
          tag,
          n.attributes.properties
            .filter(
              (p) =>
                ts.isJsxAttribute(p) &&
                /^(size|width|height|disc|iconSize|className|style|tile|compact|kind|band|inline)$/.test(
                  p.name.getText(),
                ),
            )
            .map((p) => p.getText())
            .join(" ") || "default / parent",
        );
      }
    }
    if (
      ts.isCallExpression(n) &&
      /^(avatarMarkup|badgeArtUrl|badgeRender|pinSrc|paintCard|awardRender|emblemRender|trophyRender|medalRender|top500EmblemUrl|paintAvatar|paintMarks|paintPin)$/.test(
        n.expression.getText(),
      )
    )
      add(n, n.expression.getText(), "caller geometry");
    ts.forEachChild(n, visit);
  }
  visit(src);
}
save("draw-sites", sites);
save("tiers", [
  ["Track", "Level", "Art key", "Renderer"],
  ...PASS_REWARDS.map(({ track, level, reward: r }) => {
    const id =
      r.kind === "item"
        ? r.item
        : r.kind === "ticket"
          ? r.ticket
          : r.kind === "title"
            ? r.title
            : r.kind;
    return [
      track,
      String(level),
      id,
      r.kind === "item"
        ? /^(frame|card-art)\./.test(id)
          ? "CardPiece"
          : id.startsWith("name-colour.")
            ? "NamePiece"
            : "ShopArt"
        : r.kind === "coins"
          ? "KitArt coin"
          : "Icon " +
            (r.kind === "ticket" ? "tournaments" : r.kind === "freeze" ? "streak" : "rewards"),
    ];
  }),
]);
save("assets", [
  ["Source", "Width", "Height", "Bytes"],
  ...list(
    "public/identity",
    "public/shop",
    "public/shop-art",
    "public/art",
    "public/looks",
    "public/nav",
    "docs/icons/svg",
  )
    .filter((p) => /\.(svg|webp|png)$/.test(p))
    .map((p) => {
      const { width, height } = imageSize(readFileSync(p));
      return [p, String(width), String(height), String(statSync(p).size)];
    }),
]);
