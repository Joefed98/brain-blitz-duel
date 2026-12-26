import { FitText } from "@/components/app/FitText";
import { backOrHome } from "@/lib/nav/appBack";
import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";

import { Coin } from "@/components/app/CoinCounter";
import { PhoneShell } from "@/components/duel/PhoneShell";
import { lookFromLoadout, withAvatarItems } from "@/components/identity/ProfileCard";
import { LookPreview } from "@/components/identity/LookPreview";
import { Button, Chip, EmptyState, Icon, Segmented, Skeleton } from "@/design/components";
import { gemUnlockLine } from "@/lib/practice/progressRules";
import { Avatar, AVATARS, CardPiece, GEMS, NamePiece, PlayerCard, type CardLook } from "@/design/identity";
import { useAccount } from "@/lib/account/accountApi";
import { APP_NAME } from "@/lib/brand";
import { PLAYER_COLOURS } from "@/lib/duel/playerLook";
import { NO_CHOICES, optionRows, type AvatarChoice, type AvatarOptionKind, type CatalogueItem, type EquipSlot, type LoadoutSlot } from "@/lib/identity/backend";
import { gameLookRows, lookItemName, ownedOfKind, RARITY_LABEL, slotItems } from "@/lib/identity/customise";
import { GAME_DISPLAY_NAMES } from "@/lib/duel/gameNames";
import { saveAvatar, saveSlot, useMyIdentity } from "@/lib/identity/identityApi";
import { playCueSlot } from "@/lib/sound";
import { Emote } from "@/components/cosmetics/Emote";
import { emoteCode, reactionEmotes } from "@/design/identity/cosmetics";
import { PODIUM_ENTRANCES } from "@/design/identity/cosmeticsArt.data";
import { resetCosmetics } from "@/lib/cosmetics/cosmeticsStore";
import { recordIdentityEvent } from "@/lib/identity/identityEvents";
import { useShopOn } from "@/lib/identity/shopSwitch";
import { saveCardBadges, saveTitle, useMyBadges } from "@/lib/badges/badgesApi";
import { useShownBadges } from "@/components/badges/shownBadges";
import { BADGE_BY_SLUG, CARD_BADGE_SLOTS, PASS_TITLE_DEFS, SEASON_TITLE_DEFS, TITLES, badgeArtUrl, badgeHowLine, titleName, titlesUnlocked } from "@/lib/badges/catalogue";

/**
 * Customise (wave 2, session A2; mockups docs/art/wave-2/screens/customise-1-avatar, -2-card-and-frame,
 * -3-badges-and-title): the live card at the top, then Avatar, Card, Badges and title, and Save.
 *
 * - Avatar: the 32 game avatars and the 32 colours, all free; the avatar builder's accent, feature, accessory and
 *   background (A1's getAvatarOptions) only where an avatar has more than one choice (none do yet: the art has one
 *   accent and background each and no features or accessories); the ten gem colours, each unlocked by the account's
 *   star total (C1a; a locked gem says "Unlocks at N stars"); avatar finishes, the accessory item (Neon Bolt) and the special-edition avatar list owned items
 *   only.
 * - Card: card arts, frames and name colours. Owned ones can be chosen (the 8 free card arts and Plain from the
 *   start); the rest show locked with where they come from (catalogue), shop items hidden while the Shop is off.
 * - Games (12 Nov 2026): the account's card back (drawn on every card game's face-down deck; Full House today), then
 *   each skinnable game's skin and world theme, from owned items only, each with its picture (LookPreview), the game's
 *   default always first. Saved through A1's equip() like the card slots (the server checks ownership and slot); the
 *   live stages read it on their next round (src/lib/skins/equipped.ts), on any device the account is signed in on.
 * - Badges and title (C2): up to three earned badges for the card, in the order picked, and one title from those
 *   unlocked (Rookie for everyone; badge titles with their badge; locked ones show which badge unlocks them). Only
 *   earned badges and unlocked titles can be chosen; the server checks again (badges.functions.ts).
 *
 * Save sends each change through A1's equip() and setAvatar(); a refusal shows its plain message and puts that part
 * of the card back as it was (and records equip_refused by slot and reason). Accounts only: a guest is sent to
 * Profile, whose Customise opens the save-your-progress sheet.
 */
export const Route = createFileRoute("/customise")({
  ssr: false,
  // `?tab=` opens a tab (the Badges page's Choose: `badges`); anything else opens Avatar.
  validateSearch: (search: Record<string, unknown>): { tab?: Tab } =>
    TABS.includes(search["tab"] as Tab) ? { tab: search["tab"] as Tab } : {},
  head: () => ({
    meta: [{ title: `${APP_NAME} customise` }, { name: "robots", content: "noindex" }],
  }),
  component: CustomiseScreen,
});

type Tab = "avatar" | "card" | "games" | "badges";
const TABS: readonly Tab[] = ["avatar", "card", "games", "badges"];
type CardSlot = "card-art" | "frame" | "name-colour";
const CARD_SLOTS: readonly CardSlot[] = ["card-art", "frame", "name-colour"];
const AVATAR_SLOTS: readonly { kind: LoadoutSlot; label: string; empty: string }[] = [
  { kind: "avatar-finish", label: "Finish", empty: "No finishes yet. Finishes you own show here." },
  { kind: "avatar-accessory", label: "Accessory", empty: "No accessories yet. Accessories you own show here." },
  { kind: "avatar-special-edition", label: "Special edition", empty: "No special editions yet. They come from the pass." },
];
const FIRST_AVATARS = 7;

/** A game-look choice: the game's default (id null) or an owned item, with its picture. */
function LookChoice({ id, name, game, on, onPick }: { id: string | null; name: string; game: string; on: boolean; onPick: () => void }) {
  return (
    <button type="button" role="radio" aria-checked={on} data-look-choice={id ?? "default"} onClick={onPick} className="cz-item press">
      <LookPreview id={id} game={game} />
      <FitText className="cz-item-name">{name}</FitText>
      <span className="cz-item-sub" data-wrap-ok>
        <span>{on ? "Equipped" : id ? "Owned" : "Always yours"}</span>
      </span>
    </button>
  );
}

function sameAvatar(a: AvatarChoice | null, b: AvatarChoice | null): boolean {
  return (
    (a?.id ?? null) === (b?.id ?? null) &&
    (a?.colour ?? null) === (b?.colour ?? null) &&
    (a?.gem ?? null) === (b?.gem ?? null) &&
    JSON.stringify(a?.choices ?? NO_CHOICES) === JSON.stringify(b?.choices ?? NO_CHOICES)
  );
}

const OPTION_LABEL: Record<AvatarOptionKind, string> = { accent: "Accent colour", feature: "Feature", accessory: "Accessory", background: "Background" };
/** An option id as words ("storm-crown" → "Storm crown"); the art names them when it draws them. */
const optionName = (id: string) => {
  const words = id.replace(/^[a-z0-9-]+\./, "").replace(/[-_]+/g, " ").trim();
  return words.charAt(0).toUpperCase() + words.slice(1);
};

function CustomiseScreen() {
  const router = useRouter();
  const account = useAccount();
  const identity = useMyIdentity();
  const shopOn = useShopOn();
  // The tab asked for in the address (`?tab=badges` from the Badges page's Choose), read once; Avatar otherwise.
  const [tab, setTab] = useState<Tab>(() => {
    if (typeof window === "undefined") return "avatar";
    const asked = new URLSearchParams(window.location.search).get("tab") as Tab | null;
    return asked && TABS.includes(asked) ? asked : "avatar";
  });
  const [allAvatars, setAllAvatars] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const signedIn = account.kind === "account" ? account : null;

  // Guests can't customise: Profile's Customise offers them the save-your-progress sheet instead.
  useEffect(() => {
    if (account.kind !== "unknown" && account.kind !== "account") void router.navigate({ to: "/profile", replace: true });
  }, [account.kind, router]);

  const opened = useRef(false);
  useEffect(() => {
    if (!signedIn || opened.current) return;
    opened.current = true;
    recordIdentityEvent({ event: "customise_opened" });
  }, [signedIn]);

  // The saved look (A1's loadout) and the draft the player is building on it.
  const saved = useMemo(() => {
    const look = lookFromLoadout(identity.loadout, signedIn?.colour ?? 0);
    const avatar: AvatarChoice = identity.loadout?.avatar ?? { id: "captain-joulz", colour: signedIn?.colour ?? 0, gem: null, choices: { ...NO_CHOICES } };
    const slots: Partial<Record<EquipSlot, string | null>> = {
      ...identity.loadout?.gameLooks,
      ...identity.loadout?.slots,
      "card-art": look.cardArt,
      frame: look.frame,
      "name-colour": look.nameColour,
    };
    return { avatar, slots };
  }, [identity.loadout, signedIn?.colour]);
  const [draftAvatar, setDraftAvatar] = useState<AvatarChoice | null>(null);
  // C2: the card's badges and the title (badgesApi.ts), and the drafts on them.
  const myBadges = useMyBadges();
  const mine = myBadges.badges?.account ? myBadges.badges : null;
  const [draftCard, setDraftCard] = useState<string[] | null>(null);
  const [draftTitle, setDraftTitle] = useState<string | null>(null);
  const cardBadges = draftCard ?? mine?.card ?? [];
  const title = draftTitle ?? mine?.title ?? "rookie";
  const cardChanged = draftCard !== null && draftCard.join() !== (mine?.card ?? []).join();
  const titleChanged = draftTitle !== null && draftTitle !== (mine?.title ?? "rookie");
  const [draftSlots, setDraftSlots] = useState<Partial<Record<EquipSlot, string | null>>>({});
  const avatar = draftAvatar ?? saved.avatar;
  const slotValue = (slot: EquipSlot): string | null => (slot in draftSlots ? draftSlots[slot]! : (saved.slots[slot] ?? null));
  const look: CardLook = {
    cardArt: slotValue("card-art"),
    frame: slotValue("frame"),
    nameColour: slotValue("name-colour"),
    avatar: withAvatarItems(avatar, {
      "avatar-finish": slotValue("avatar-finish"),
      "avatar-accessory": slotValue("avatar-accessory"),
      "avatar-special-edition": slotValue("avatar-special-edition"),
    }),
  };
  const changedSlots = (Object.keys(draftSlots) as EquipSlot[]).filter((slot) => (draftSlots[slot] ?? null) !== (saved.slots[slot] ?? null));
  const avatarChanged = draftAvatar !== null && !sameAvatar(draftAvatar, saved.avatar);
  const dirty = changedSlots.length > 0 || avatarChanged || cardChanged || titleChanged;

  const pick = (slot: EquipSlot, id: string | null) => {
    setMessage(null);
    setDraftSlots((d) => ({ ...d, [slot]: id }));
  };
  // Gem colours this account has unlocked (the server's, through A1's loadout).
  const unlockedGems = new Set(identity.loadout?.unlockedGems ?? []);
  const pickAvatar = (change: Partial<AvatarChoice>) => {
    setMessage(null);
    setDraftAvatar({ ...avatar, ...change });
  };

  const save = async () => {
    if (!dirty || saving) return;
    setSaving(true);
    setMessage(null);
    const refusals: string[] = [];
    for (const slot of changedSlots) {
      const answer = await saveSlot(slot, draftSlots[slot] ?? null);
      if (!answer.ok) {
        refusals.push(answer.message);
        recordIdentityEvent({ event: "equip_refused", slot, reason: answer.reason });
      }
    }
    if (avatarChanged && draftAvatar) {
      const answer = await saveAvatar(draftAvatar);
      if (!answer.ok) {
        refusals.push(answer.message);
        recordIdentityEvent({ event: "equip_refused", slot: "avatar", reason: answer.reason });
      }
    }
    if (cardChanged && draftCard) {
      const answer = await saveCardBadges(draftCard);
      if (!answer.ok) refusals.push(answer.message);
    }
    if (titleChanged && draftTitle) {
      const answer = await saveTitle(draftTitle);
      if (!answer.ok) refusals.push(answer.message);
    }
    // One sound a save (Lane D, group 3): a refusal N120; else looks saved (an avatar, card art, frame, name colour or a
    // game look) N119; else only the card's badges or the title N118.
    playCueSlot(refusals.length ? "moment.customise.refused" : changedSlots.length || avatarChanged ? "moment.customise.saved" : "moment.customise.title");
    // Rooms ask for players' cosmetics again (this player's new look shows there too).
    resetCosmetics();
    setDraftCard(null);
    setDraftTitle(null);
    // Saved parts now come from the loadout A1 answered with; refused parts go back to what was saved (the draft is
    // dropped either way, so the card shows exactly the saved look).
    setDraftSlots({});
    setDraftAvatar(null);
    setSaving(false);
    if (refusals.length) setMessage([...new Set(refusals)].join(" "));
  };

  const coins = identity.coins;
  const name = signedIn?.username ?? "";

  return (
    <PhoneShell skin="profile" bare>
      <div className="cz-page" data-customise={signedIn ? (identity.live ? "ready" : "not-ready") : "loading"}>
        <header className="cz-head">
          <span className="cz-head-title">
            <Button variant="icon" aria-label="Back" onClick={() => backOrHome(router as never, "/profile")} className="-ml-2.5">
              <Icon name="back" size={22} />
            </Button>
            <h1>Customise</h1>
          </span>
          {shopOn && coins !== null ? (
            <span className="jz-coins" data-coin-counter="customise" aria-label={`${coins.toLocaleString("en-GB")} coins`}>
              <Coin />
              <span className="jz-coins-value">{coins.toLocaleString("en-GB")}</span>
            </span>
          ) : null}
        </header>

        {!signedIn ? (
          <Skeleton kind="card" />
        ) : (
          <>
            <PlayerCard
              look={look}
              name={name}
              playerNumber={signedIn.playerNumber}
              title={mine ? titleName(title) : null}
              badges={mine ? cardBadges : undefined}
              label="Your card, as it will look"
              liveArt
            />
            <Segmented<Tab>
              label="Customise"
              className="cz-tabs"
              radio
              value={tab}
              onChange={setTab}
              options={[
                { value: "avatar", label: "Avatar", data: { "data-customise-tab": "avatar" } },
                { value: "card", label: "Card", data: { "data-customise-tab": "card" } },
                { value: "games", label: "Games", data: { "data-customise-tab": "games" } },
                { value: "badges", label: "Badges and title", data: { "data-customise-tab": "badges" } },
              ]}
            />
            {message ? (
              <p role="alert" className="cz-message" data-customise-message>
                {message}
              </p>
            ) : null}
            {!identity.live ? (
              <EmptyState layout="card" tone="cool" title="Customise opens soon" body="Your card’s looks can’t be saved yet." data-customise-soon="" />
            ) : tab === "avatar" ? (
              <>
                <section className="cz-section" aria-label="Avatar">
                  <span className="cz-label">Avatar</span>
                  <div role="radiogroup" aria-label="Avatar" className="cz-avatars">
                    {(allAvatars ? AVATARS : AVATARS.slice(0, FIRST_AVATARS)).map((a) => (
                      <button
                        key={a.id}
                        type="button"
                        role="radio"
                        aria-checked={avatar.id === a.id}
                        data-avatar-choice={a.id}
                        onClick={() => pickAvatar({ id: a.id, choices: { ...NO_CHOICES } })}
                        className="cz-avatar press"
                      >
                        <Avatar look={{ id: a.id, colour: avatar.colour, gem: avatar.gem }} size={52} />
                        <span data-wrap-ok>{a.name}</span>
                      </button>
                    ))}
                    {allAvatars ? null : (
                      <button type="button" onClick={() => setAllAvatars(true)} className="cz-avatar press" data-avatars-all>
                        <span className="jz-best">+{AVATARS.length - FIRST_AVATARS}</span>
                        <span>All {AVATARS.length}</span>
                      </button>
                    )}
                  </div>
                </section>
                <section className="cz-section" aria-label="Gem colours">
                  <span className="cz-label-row">
                    <span className="cz-label">Gem colours</span>
                    <span className="cz-meta">Earned with mastery stars</span>
                  </span>
                  {/* Unlocked with the account's star total (wave 2 C1a, progressRules.ts GEM_THRESHOLDS; the server's
                      gem_unlocks); a locked gem says the stars it needs. setAvatar refuses a locked gem whatever is sent. */}
                  <div className="cz-gems" data-gems-locked>
                    {GEMS.map((g) => {
                      const swatch = { ["--sw" as string]: `linear-gradient(160deg, ${g.stops.join(", ")})` };
                      if (unlockedGems.has(g.id)) {
                        return (
                          <button
                            key={g.id}
                            type="button"
                            role="radio"
                            aria-checked={avatar.gem === g.id}
                            aria-label={g.name}
                            data-gem={g.id}
                            data-gem-choice={g.id}
                            onClick={() => pickAvatar({ gem: g.id })}
                            className="cz-gem press"
                          >
                            <span style={swatch} data-unlocked="" />
                            <span>{g.name}</span>
                          </button>
                        );
                      }
                      const line = gemUnlockLine(g.id);
                      return (
                        <span key={g.id} className="cz-gem" data-gem={g.id} data-locked="" aria-label={`${g.name}, locked. ${line}`} role="img">
                          <span style={swatch}>
                            <Icon name="lock" size={18} tone="text" />
                          </span>
                          <span>{g.name}</span>
                          <span data-gem-unlock className="cz-gem-unlock">{line}</span>
                        </span>
                      );
                    })}
                  </div>
                </section>
                <section className="cz-section" aria-label="Main colour">
                  <span className="cz-label">Main colour</span>
                  <div role="radiogroup" aria-label="Main colour" className="cz-swatches">
                    {PLAYER_COLOURS.map((c, i) => (
                      <button
                        key={c.name}
                        type="button"
                        role="radio"
                        aria-checked={avatar.colour === i && !avatar.gem}
                        aria-label={c.name}
                        data-colour-choice={i}
                        onClick={() => pickAvatar({ colour: i, gem: null })}
                        className="cz-swatch press"
                      >
                        <span style={{ ["--sw" as string]: `var(--jz-player-${i})` }} />
                      </button>
                    ))}
                  </div>
                </section>
                {/* The avatar builder's own options (getAvatarOptions): a row only where there is a real choice (more than one). */}
                {optionRows(identity.avatarOptions, avatar.id).map((row) => {
                  const chosen = avatar.choices?.[row.kind] ?? row.default;
                  return (
                    <section key={row.kind} className="cz-section" aria-label={OPTION_LABEL[row.kind]} data-avatar-option={row.kind}>
                      <span className="cz-label">{OPTION_LABEL[row.kind]}</span>
                      <div role="radiogroup" aria-label={OPTION_LABEL[row.kind]} className="flex flex-wrap gap-2">
                        {row.options.map((option) => (
                          <Chip
                            key={option}
                            role="radio"
                            selected={chosen === option}
                            data-option-choice={option}
                            onClick={() => pickAvatar({ choices: { ...NO_CHOICES, ...avatar.choices, [row.kind]: option } })}
                          >
                            {optionName(option)}
                          </Chip>
                        ))}
                      </div>
                    </section>
                  );
                })}
                {AVATAR_SLOTS.map(({ kind, label, empty }) => {
                  const mine = ownedOfKind(identity.catalogue, kind, identity.owned);
                  return (
                    <section key={kind} className="cz-section" aria-label={label} data-avatar-slot={kind}>
                      <span className="cz-label">{label}</span>
                      {mine.length ? (
                        <div className="flex flex-wrap gap-2">
                          <Chip selected={slotValue(kind) === null} onClick={() => pick(kind, null)}>
                            None
                          </Chip>
                          {mine.map((item) => (
                            <Chip key={item.id} selected={slotValue(kind) === item.id} onClick={() => pick(kind, item.id)} data-item={item.id}>
                              {item.name}
                            </Chip>
                          ))}
                        </div>
                      ) : (
                        <p className="cz-empty" data-slot-empty>
                          {empty}
                        </p>
                      )}
                    </section>
                  );
                })}
                <ExtrasSections
                  catalogue={identity.catalogue}
                  owned={identity.owned}
                  slotValue={slotValue}
                  pick={pick}
                />
              </>
            ) : tab === "games" ? (
              <GameLooks
                catalogue={identity.catalogue}
                owned={identity.owned}
                value={slotValue}
                onPick={pick}
              />
            ) : tab === "card" ? (
              CARD_SLOTS.map((slot) => {
                const rows = slotItems(identity.catalogue, slot, identity.owned, shopOn);
                const label = slot === "card-art" ? "Card art" : slot === "frame" ? "Frame" : "Name colour";
                return (
                  <section key={slot} className="cz-section" aria-label={label} data-card-slot={slot}>
                    <span className="cz-label">{label}</span>
                    <div role="radiogroup" aria-label={label} className="cz-items">
                      {slot === "name-colour" ? (
                        <button
                          type="button"
                          role="radio"
                          aria-checked={slotValue(slot) === null}
                          data-item-choice="plain"
                          onClick={() => pick(slot, null)}
                          className="cz-item press"
                        >
                          <FitText data-names="" className="cz-name-line"><NamePiece id={null} name={name} /></FitText>
                          <span className="cz-item-name">Plain</span>
                          <span className="cz-item-sub" data-wrap-ok>
                            <span>{slotValue(slot) === null ? "Equipped" : "Owned"}</span>
                          </span>
                        </button>
                      ) : null}
                      {rows.map(({ item, owned, from }) => {
                        const on = slotValue(slot) === item.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            role="radio"
                            aria-checked={on}
                            aria-disabled={!owned || undefined}
                            data-item-choice={item.id}
                            data-locked={owned ? undefined : ""}
                            onClick={() => (owned ? pick(slot, item.id) : undefined)}
                            className="cz-item press"
                          >
                            {item.rarity ? (
                              <span className="cz-rarity" data-rarity={item.rarity}>
                                {RARITY_LABEL[item.rarity]}
                              </span>
                            ) : null}
                            {slot === "name-colour" ? <FitText data-names="" className="cz-name-line"><NamePiece id={item.id} name={name} /></FitText> : <CardPiece id={item.id} liveArt />}
                            <span className="cz-item-name">{item.name}</span>
                            <span className="cz-item-sub" data-wrap-ok>
                              {owned ? (
                                <span>{on ? "Equipped" : "Owned"}</span>
                              ) : (
                                <>
                                  <Icon name="lock" size={18} tone="text-3" className="-m-px" />
                                  <span>{from}</span>
                                </>
                              )}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </section>
                );
              })
            ) : (
              <BadgesAndTitle
                mine={mine}
                live={myBadges.live}
                card={cardBadges}
                title={title}
                onCard={(next) => {
                  setMessage(null);
                  setDraftCard(next);
                }}
                onTitle={(next) => {
                  setMessage(null);
                  setDraftTitle(next);
                }}
              />
            )}
          </>
        )}
        {/* The page column's last item, sticky at the screen's bottom (28 Nov 2026): it stays in view while the page
            scrolls and rests after the last section at the end, never over it (it was fixed over the page). Shown only
            while there is an unsaved change (or a save is going); otherwise its place is kept but nothing is drawn, so
            the page never moves when it comes or goes. */}
        {signedIn && identity.live ? (
          <div className="cz-footer" data-shown={dirty || saving ? "" : undefined} aria-hidden={dirty || saving ? undefined : true} inert={!(dirty || saving)}>
            <Button variant="gold" size={52} block loading={saving} disabled={!dirty} onClick={() => void save()} data-customise-save>
              {saving ? "Saving" : "Save"}
            </Button>
          </div>
        ) : null}
      </div>
    </PhoneShell>
  );
}

/**
 * The Games tab (12 Nov 2026): the card back, then each game the player owns a look for, owned items only, the default
 * first. A game the player owns nothing for has nothing to choose, so it has no section; the line under the card back
 * says where the rest come from.
 */
function GameLooks({
  catalogue,
  owned,
  value,
  onPick,
}: {
  catalogue: readonly CatalogueItem[];
  owned: ReadonlySet<string>;
  value: (slot: EquipSlot) => string | null;
  onPick: (slot: EquipSlot, id: string | null) => void;
}) {
  const { cardBacks, games } = gameLookRows(catalogue, owned, GAME_DISPLAY_NAMES);
  const group = (slot: EquipSlot, label: string, game: string, items: readonly CatalogueItem[], defaultName: string, gameName = "") => (
    <div role="radiogroup" aria-label={label} className="cz-items" data-look-slot={slot}>
      <LookChoice id={null} name={defaultName} game={game} on={value(slot) === null} onPick={() => onPick(slot, null)} />
      {items.map((item) => (
        <LookChoice key={item.id} id={item.id} name={lookItemName(item, gameName)} game={game} on={value(slot) === item.id} onPick={() => onPick(slot, item.id)} />
      ))}
    </div>
  );
  return (
    <>
      <section className="cz-section" aria-label="Card back" data-look-section="card-back">
        <span className="cz-label-row">
          <span className="cz-label">Card back</span>
          <span className="cz-meta">Every card game</span>
        </span>
        {group("card-back", "Card back", "pokersquares", cardBacks, "Classic")}
      </section>
      {games.map((g) => (
        <section key={g.game} className="cz-section" aria-label={g.name} data-look-section={g.game}>
          <span className="cz-label">{g.name}</span>
          {g.skins.length ? group(`game-skin:${g.game}`, `${g.name} skin`, g.game, g.skins, "Standard skin", g.name) : null}
          {g.hasWorlds && g.worlds.length ? group(`world-theme:${g.game}`, `${g.name} world`, g.game, g.worlds, "Standard world", g.name) : null}
        </section>
      ))}
      <p className="cz-empty" data-looks-note>
        {games.length
          ? "Skins and worlds you own show here, by game."
          : "Skins and worlds you own show here, by game. Get them in the shop or the season pass."}
      </p>
    </>
  );
}

const NO_BADGES: readonly { slug: string }[] = [];

/** Customise's third tab (C2; mockup docs/art/wave-2/screens/customise-3-badges-and-title.png). */
function BadgesAndTitle({
  mine,
  live,
  card,
  title,
  onCard,
  onTitle,
}: {
  mine: { earned: { slug: string; number: number | null }[]; passTitles?: string[]; seasonTitles?: string[] } | null;
  live: boolean;
  card: string[];
  title: string;
  onCard: (next: string[]) => void;
  onTitle: (next: string) => void;
}) {
  const shown = new Set(useShownBadges(mine?.earned ?? NO_BADGES).map((b) => b.slug));
  if (!live || !mine) {
    return <EmptyState layout="card" tone="cool" title="Badges are loading" body="Your badges and titles show here." data-badges-soon="" />;
  }
  const earned = mine.earned.filter((b) => BADGE_BY_SLUG.has(b.slug));
  const unlocked = new Set(titlesUnlocked(new Set(earned.map((b) => b.slug))).map((t) => t.id));
  // The Season pass's titles (wave 2 D2): listed once unlocked on the pass, and equippable.
  const passTitles = PASS_TITLE_DEFS.filter((t) => mine.passTitles?.includes(t.id));
  for (const t of passTitles) unlocked.add(t.id);
  // The season titles (wave 4 W4d): listed once granted at a season's end, and equippable.
  const seasonTitles = SEASON_TITLE_DEFS.filter((t) => mine.seasonTitles?.includes(t.id));
  for (const t of seasonTitles) unlocked.add(t.id);
  // A locked title is listed only while its badge can be earned (Joe, 25 Dec 2026).
  const titles = TITLES.filter((t) => t.kind === "starter" || (t.kind === "badge" && (unlocked.has(t.id) || shown.has(t.badge ?? ""))));
  const toggle = (slug: string) => {
    if (card.includes(slug)) onCard(card.filter((s) => s !== slug));
    else if (card.length < CARD_BADGE_SLOTS) onCard([...card, slug]);
  };
  return (
    <>
      <section className="cz-section" aria-label="Badges" data-badge-slots>
        <span className="cz-label-row">
          <span className="cz-label">Show up to 3 on your card</span>
          <span className="cz-meta" data-badges-chosen>
            {card.length} of {CARD_BADGE_SLOTS} chosen
          </span>
        </span>
        {earned.length ? (
          <div className="bd-grid" role="group" aria-label="Your badges">
            {earned.map((b) => {
              const def = BADGE_BY_SLUG.get(b.slug)!;
              const on = card.includes(b.slug);
              const full = !on && card.length >= CARD_BADGE_SLOTS;
              return (
                <button
                  key={b.slug}
                  type="button"
                  aria-pressed={on}
                  aria-disabled={full || undefined}
                  data-badge-choice={b.slug}
                  onClick={() => toggle(b.slug)}
                  className="bd-tile press"
                >
                  <img src={badgeArtUrl(b.slug)} alt="" width={56} height={56} draggable={false} />
                  <FitText className="bd-name">{def.name}</FitText>
                  <span className="bd-how">{b.number !== null ? `#${String(b.number).padStart(4, "0")}` : on ? "On your card" : "Earned"}</span>
                </button>
              );
            })}
          </div>
        ) : (
          <p className="cz-empty" data-badges-empty>
            Badges you earn show here. See them all on your Profile.
          </p>
        )}
      </section>
      <section className="cz-section" aria-label="Title" data-title-slot>
        <span className="cz-label">Title, shown under your name</span>
        <div role="radiogroup" aria-label="Title" className="bd-titles">
          {[...titles, ...passTitles, ...seasonTitles].map((t) => {
            const open = unlocked.has(t.id);
            const badge = t.badge ? BADGE_BY_SLUG.get(t.badge) : undefined;
            const how = t.kind === "starter" ? "Everyone starts here" : t.kind === "pass" ? "Season 1 pass" : t.kind === "season" ? "Season 1 peak tier" : open ? `${badge?.name ?? ""} badge` : badge ? `${badge.name} badge: ${badgeHowLine(badge)}` : "";
            return (
              <button
                key={t.id}
                type="button"
                role="radio"
                aria-checked={title === t.id}
                aria-disabled={!open || undefined}
                data-title-choice={t.id}
                data-locked={open ? undefined : ""}
                onClick={() => (open ? onTitle(t.id) : undefined)}
                className="bd-title press"
              >
                <span className="bd-radio" aria-hidden="true" />
                <span className="bd-title-text">
                  <span className="bd-title-name">{t.name}</span>
                  <span className="bd-title-how">{how}</span>
                </span>
                {open ? null : <Icon name="lock" size={18} tone="text-3" />}
              </button>
            );
          })}
        </div>
      </section>
    </>
  );
}

const REACTION_SLOT_IDS: readonly LoadoutSlot[] = ["reaction-1", "reaction-2", "reaction-3", "reaction-4"];

/**
 * Wave 2 E2: the rest of the look, on the Avatar tab under the avatar's own items (owned ones only, like them):
 * the reactions sent in rooms (up to four packs, the reaction slots), the win celebration and podium entrance shown on
 * a room's final screen, and the tile style of the player's own game tiles in Practice. Saved with the rest through
 * A1's equip(); the server checks ownership again.
 */
function ExtrasSections({
  catalogue,
  owned,
  slotValue,
  pick,
}: {
  catalogue: ReturnType<typeof useMyIdentity>["catalogue"];
  owned: ReadonlySet<string>;
  slotValue: (slot: LoadoutSlot) => string | null;
  pick: (slot: LoadoutSlot, id: string | null) => void;
}) {
  const reactions = ownedOfKind(catalogue, "reaction", owned);
  const celebrations = ownedOfKind(catalogue, "celebration", owned);
  const wins = celebrations.filter((i) => !PODIUM_ENTRANCES.includes(i.id));
  const entrances = celebrations.filter((i) => PODIUM_ENTRANCES.includes(i.id));
  const tiles = ownedOfKind(catalogue, "tile-style", owned);
  const onSlots = REACTION_SLOT_IDS.map((slot) => slotValue(slot));
  const toggleReaction = (id: string) => {
    const at = onSlots.indexOf(id);
    if (at >= 0) return pick(REACTION_SLOT_IDS[at]!, null);
    const free = onSlots.indexOf(null);
    if (free >= 0) pick(REACTION_SLOT_IDS[free]!, id);
  };
  const single = (slot: LoadoutSlot, label: string, items: typeof celebrations, empty: string) => (
    <section className="cz-section" aria-label={label} data-avatar-slot={slot}>
      <span className="cz-label">{label}</span>
      {items.length ? (
        <div className="flex flex-wrap gap-2">
          <Chip selected={slotValue(slot) === null} onClick={() => pick(slot, null)}>
            None
          </Chip>
          {items.map((item) => (
            <Chip key={item.id} selected={slotValue(slot) === item.id} onClick={() => pick(slot, item.id)} data-item={item.id}>
              {item.name}
            </Chip>
          ))}
        </div>
      ) : (
        <p className="cz-empty" data-extra-empty>
          {empty}
        </p>
      )}
    </section>
  );
  const chosen = onSlots.filter((id): id is string => id !== null);
  return (
    <>
      <section className="cz-section" aria-label="Reactions" data-avatar-slot="reactions">
        <span className="cz-label-row">
          <span className="cz-label">Reactions</span>
          <span className="cz-meta" data-reactions-chosen>
            {chosen.length} of {REACTION_SLOT_IDS.length} in rooms
          </span>
        </span>
        {reactions.length ? (
          <>
            <div className="flex flex-wrap gap-2">
              {reactions.map((item) => {
                const on = chosen.includes(item.id);
                return (
                  <Chip
                    key={item.id}
                    selected={on}
                    aria-disabled={!on && chosen.length >= REACTION_SLOT_IDS.length ? true : undefined}
                    onClick={() => toggleReaction(item.id)}
                    data-item={item.id}
                  >
                    {item.name}
                  </Chip>
                );
              })}
            </div>
            {chosen.length ? (
              <div className="jz-emote-row" data-reactions-preview>
                {chosen.flatMap((pack) => reactionEmotes(pack).map((_, i) => <Emote key={`${pack}#${i}`} code={emoteCode(pack, i)} height={26} />))}
              </div>
            ) : null}
          </>
        ) : (
          <p className="cz-empty" data-extra-empty>
            No reactions yet. Reactions you own show here, to send in rooms.
          </p>
        )}
      </section>
      {single("celebration", "Win celebration", wins, "No celebrations yet. Yours plays when you win a room.")}
      {single("podium-entrance", "Podium entrance", entrances, "No podium entrances yet. They come from the pass.")}
      {single("tile-style", "Practice tiles", tiles, "No tile styles yet. Yours dresses your game tiles in Practice.")}
    </>
  );
}
