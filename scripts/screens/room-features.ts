/**
 * The kind of room, Connect a TV and watching (2 Jan 2027, docs/rooms-tv-jan2.md; signed on PRs 958 and 959), each as its host sees it with the
 * switch and the door stood in: the signed sheets' own rooms and names, so scripts/shots/room-features-shots.ts can put each beside its
 * sheet. Drawn at every size for theme-check and no-wrap-check. Found by scripts/area-screens.ts.
 */
import { readFileSync } from "node:fs";

import type { Page } from "playwright";

import { ALL_SIZES, room, type ThemeScreen } from "../theme-screens";
import { ROOM_CARDS } from "./rooms-lobby";
import { watchScreens } from "./watch-fixture";

type Room = ReturnType<ReturnType<typeof room>>;

const NAMES = ["AlexandriaRiver1", "Sam", "Kit", "Bartholomew_Smit", "Priya", "TheInventor_2026", "Jo", "MontgomeryWilks1", "Nkechi", "Dev", "Hana", "Freya", "Rowan", "Bilal", "Noor", "Leo"];
const COLOURS = [4, 26, 16, 8, 3, 6, 24, 9, 1, 12, 7, 10, 2, 13, 27, 21];
const LETTERS = [14, 15];
const cards = Object.fromEntries(
  Object.entries(ROOM_CARDS.__harnessRoomCards.cards as Record<string, { card: Record<string, unknown> }>).flatMap(([id, c]) => {
    const seat = Number(id.slice(1)) - 1;
    return LETTERS.includes(seat) ? [] : [[id, { ...c, card: { ...c.card, colour: COLOURS[seat], frame: "frame.plain" } }]];
  }),
);
/** Switches on, and a room whose host the door lets in. `games`: the party games' stand-ins, until the first is built. */
export const FEATURES_ON = {
  __DUELZ_ROOM_FEATURES__: ["kinds", "tv", "watch"],
  __DUELZ_PARTY_ROOMS__: true,
  __DUELZ_PARTY_GAMES__: ["sprint", "asteroids"],
  __harnessRoomFeatures: { kinds: true, tv: true, watch: true },
  __harnessRoomCards: { cards, hiddenOutside: [] },
};

export const CLASSIC = ["word", "speed", "attention", "pattern", "logic", "retro", "sports", "cards", "action", "strategy", "rounds:6", "groups:2", "joulz:final", "kind:classic"];
const PARTY = [...CLASSIC.slice(0, -1), "party:room"];
const MIXED = [...PARTY, "party:mixed"];

const lobby = (name: string, players: number, settings: string[], host: boolean, extra: Partial<ThemeScreen> = {}): ThemeScreen => ({
  name: `room-features: ${name}`,
  mode: "room",
  room: () => {
    const r: Room = room("waiting", "starting", { players, settings, colours: (slot) => COLOURS[slot - 1]!, ...(host ? {} : { host: "u2" }) })();
    return { ...r, duel: { ...r.duel, room_code: "K7QM", max_players: 16 }, players: r.players.map((p) => ({ ...p, display_name: NAMES[p.player_slot - 1]! })) };
  },
  globals: { ...FEATURES_ON, ...(host ? {} : { __harnessGuest: true }) },
  sizes: ALL_SIZES,
  waitMs: 1500,
  ...extra,
});

const choose = async (page: Page) => {
  await page.getByRole("button", { name: "Create a room" }).click();
  await page.locator("[data-kind-chooser]").waitFor({ timeout: 10_000 });
};
const settings = async (page: Page) => {
  await page.locator("[data-room-settings]").first().click();
  await page.locator("[data-room-settings-sheet]").waitFor({ timeout: 10_000 });
};

/* Connect a TV, the phone's pages. The camera is stood in by a picture of the TV's own waiting page (docs/design/rooms-tv/). */
const SAMS = ["Sam", "AlexandriaRiver1", "Kit", "Bartholomew_Smit", "Priya", "Jo"];
const SAMS_COLOURS = [26, 4, 16, 8, 3, 24];
export const tvRoom = () => {
  const r: Room = room("waiting", "starting", { players: 6, settings: PARTY, colours: (slot) => SAMS_COLOURS[slot - 1]! })();
  return { ...r, duel: { ...r.duel, room_code: "ZK4P", max_players: 16 }, players: r.players.map((p) => ({ ...p, display_name: SAMS[p.player_slot - 1]! })) };
};
/** `read`: the app's own reader looks at it, as on an iPhone; else the picture's code is left unread, for a still. */
export const camera = (page: Page, seen: string | null, read = false) =>
  page.evaluate(async ({ src, read }) => {
    (window as unknown as { BarcodeDetector: unknown }).BarcodeDetector = read
      ? undefined
      : class {
          static getSupportedFormats = async () => ["qr_code"];
          detect = async () => [];
        };
    const canvas = document.createElement("canvas");
    canvas.width = 1080;
    canvas.height = 1440;
    const ctx = canvas.getContext("2d")!;
    const picture = new Image();
    if (src) {
      picture.src = src;
      await picture.decode();
    }
    const draw = () => {
      const night = ctx.createRadialGradient(540, 700, 60, 540, 700, 900);
      night.addColorStop(0, "rgb(51 65 95)");
      night.addColorStop(1, "rgb(12 17 30)");
      ctx.fillStyle = night;
      ctx.fillRect(0, 0, 1080, 1440);
      ctx.save();
      ctx.translate(540, 700);
      ctx.rotate(-0.02);
      ctx.fillStyle = "rgb(5 7 14)";
      ctx.fillRect(-562, -312, 1116, 645);
      ctx.drawImage(picture, -542, -292, 1076, 605);
      ctx.restore();
    };
    draw();
    setInterval(draw, 200);
    const getUserMedia = async () => {
      if (!src) throw new DOMException("refused", "NotAllowedError");
      const stream = canvas.captureStream(5);
      (window as unknown as { __cameraTracks?: MediaStreamTrack[] }).__cameraTracks = stream.getTracks();
      return stream;
    };
    Object.defineProperty(navigator, "mediaDevices", { configurable: true, value: { getUserMedia } });
  }, { src: seen, read });
export const waitingTv = (): string => `data:image/webp;base64,${readFileSync(new URL("../../docs/design/rooms-tv/tv-waiting-1920x1080.webp", import.meta.url)).toString("base64")}`;
const connect = (seen: string | null = null) => async (page: Page) => {
  await camera(page, seen);
  await page.locator("[data-room-menu]").first().click();
  await page.getByText("Connect a TV", { exact: true }).first().click();
  await page.locator("[data-connect-tv]:not([data-connect-tv='loading'])").waitFor({ timeout: 15_000 });
};
const tv = (name: string, status: unknown, go: ThemeScreen["go"]): ThemeScreen => ({
  name: `room-features: ${name}`,
  mode: "room",
  room: tvRoom,
  globals: { ...FEATURES_ON, __harnessTvPair: { status } },
  go,
  sizes: ALL_SIZES,
  waitMs: 1500,
});
const NONE = { tv: "none", mine: false };

const WATCH_SCREENS = watchScreens(FEATURES_ON);
export const ROOM_FEATURES_SCREENS: ThemeScreen[] = [
  { name: "room-features: choose", mode: "rooms", globals: FEATURES_ON, go: choose, plain: true, sizes: ALL_SIZES, waitMs: 900 },
  { name: "room-features: choose, no party game built", mode: "rooms", globals: { ...FEATURES_ON, __DUELZ_PARTY_GAMES__: [] }, go: choose, plain: true, sizes: ALL_SIZES, waitMs: 900 },
  lobby("lobby, Party", 5, PARTY, false),
  lobby("lobby, Classic", 5, CLASSIC, false),
  lobby("lobby, Mixed", 5, MIXED, false),
  lobby("lobby, Party, 16 players", 16, PARTY, false),
  lobby("lobby, Party, the host", 5, PARTY, true),
  lobby("lobby, Classic, the host alone", 1, CLASSIC, true),
  lobby("settings, Party", 5, PARTY, true, { go: settings }),
  lobby("settings, Mixed", 5, MIXED, true, { go: settings }),
  tv("tv, scan", NONE, async (page) => connect(waitingTv())(page)),
  tv("tv, camera off", NONE, connect()),
  tv("tv, code wrong", NONE, async (page) => {
    await connect()(page);
    await page.getByRole("textbox", { name: "TV code" }).fill("K7R4MB");
    await page.locator("[data-problem]").waitFor({ timeout: 5_000 });
  }),
  tv("tv, code", NONE, async (page) => {
    await connect()(page);
    await page.getByRole("button", { name: "Show a code for the TV instead" }).click();
    await page.locator("[data-connect-tv='code'] svg path").first().waitFor({ state: "attached", timeout: 5_000 });
  }),
  tv("tv, connected", { tv: "on", mine: true }, connect()),
  ...WATCH_SCREENS,
];

export default (): ThemeScreen[] => ROOM_FEATURES_SCREENS;
