/** A first visit, the first game, and a guest who becomes a player. */
import { sleep, stage, type Hunt, type Pace } from "./kit";
import { playByHand, roundScreen } from "./play";

async function welcome(h: Hunt, pace: Pace, kind: "puzzle" | "arcade", size: [number, number], reduced = false, lost = false) {
  const p = await h.phone(kind, { known: false, pace, size, reduced });
  await p.go("/");
  if (!(await p.see("[data-welcome=choice]", 40_000, "the welcome"))) return p;
  await p.strip("welcome", [0, 600]);
  await p.tap(`[data-card=${kind}]`, { quiet: true });
  await p.strip("dealt", [150, 700, 1500]);
  await p.see("[data-welcome-lesson], [data-game-stage]", 20_000, "the first game");
  await p.strip("lesson", [0, 1500, 4000]);
  if (lost) { await p.offline(true); h.say("no signal from here"); }
  h.say(`lesson: ${(await p.text()).slice(0, 240)}`);
  for (let i = 0; i < 20; i++) {
    const s = await roundScreen(p);
    if (["reveal", "box"].includes(s)) break;
    if (kind === "puzzle") {
      await p.tap(/^go$/i, { may: true, ms: 300, quiet: true });
      // The next number, as a finger finds it.
      const spots = p.page.locator("[data-ascend-spot]:not([inert])").filter({ visible: true });
      for (let n = 0, all = await spots.count().catch(() => 0); n < Math.min(all, 6); n++) await spots.nth(n).tap({ timeout: 500 }).catch(() => undefined);
      await sleep(250);
    } else await playByHand(p, 6000, 3 + i);
    await p.shot(`play-${i}-${s}`);
  }
  await p.strip("end", [0, 1200, 3000, 6000]);
  h.say(`after play: ${await roundScreen(p)} | ${(await p.text()).slice(0, 300)}`);
  for (let i = 0; i < 6; i++) {
    if (await p.page.locator("[data-welcome-name-input], [data-next]").filter({ visible: true }).first().isVisible().catch(() => false)) break;
    if (!(await p.tap(/^(continue|next|done|carry on|see)/i, { may: true, ms: 2500, quiet: true }))) await sleep(1200);
    await sleep(900);
    await p.shot(`on-${i}`);
  }
  if (await p.see("[data-welcome-name-input]", 10_000, "the name")) {
    await p.shot("name");
    await p.tap("[data-welcome-keep]", { may: true });
    await p.see("[data-next]", 8000, "what next");
    await p.strip("next", [0, 800]);
    h.say(`next: ${(await p.text()).slice(0, 300)}`);
    await p.tap("[data-welcome-home]", { quiet: true });
    await p.strip("home", [150, 600, 1500, 3000]);
  }
  await p.dump();
  return p;
}
export const puzzle = async (h: Hunt, pace: Pace) => void (await welcome(h, pace, "puzzle", [390, 844]));
export const arcade = async (h: Hunt, pace: Pace) => void (await welcome(h, pace, "arcade", [375, 667]));
/** The signal goes as the lesson opens, and stays gone. */
export const offline = async (h: Hunt, pace: Pace) => void (await welcome(h, pace, "puzzle", [390, 844], false, true));
export const offlineArcade = async (h: Hunt, pace: Pace) => void (await welcome(h, pace, "arcade", [375, 667], false, true));
export const still = async (h: Hunt, pace: Pace) => void (await welcome(h, pace, "arcade", [360, 640], true));

/** The code from the last email the stage's sign-in stand-in "sent". */
export async function code(email: string): Promise<string> {
  for (let i = 0; i < 40; i++) {
    const r = await fetch(`${stage.gateUrl}/__mail?to=${encodeURIComponent(email)}`).then((x) => (x.ok ? x.json() : null), () => null) as { token: string } | null;
    if (r?.token) return r.token;
    await sleep(250);
  }
  return "";
}

/** A guest who becomes a player: plays a room's lobby as a guest, signs up with an email, and is the same person after. */
export async function signup(h: Hunt, pace: Pace) {
  const p = await h.phone("guest", { pace });
  const email = `hunt${Date.now()}@example.com`;
  await p.go("/rooms", "#name");
  await p.page.waitForTimeout(1500);
  await p.page.fill("#name", "Guesty");
  await p.tap("Create a room", { quiet: true });
  await p.strip("creating", [200, 900]);
  await p.see("[data-lobby-grid], [data-lobby]", 30_000, "the lobby");
  await p.strip("lobby", [0, 1500]);
  await p.page.goBack();
  await p.strip("back-from-lobby", [300, 1500]);
  h.say(`back: ${p.page.url()} ${(await p.text()).slice(0, 160)}`);
  await p.go("/profile", "[data-profile-page]");
  await p.shot("you-as-guest");
  await p.go("/account?start=email&from=/", "#account-email");
  await sleep(1200);
  await p.page.fill("#account-email", email);
  await p.tap("[data-account-send]");
  await p.see("[data-account-new-player]");
  await p.shot("no-player");
  await p.tap("[data-account-new-player]");
  await p.see("#account-username");
  await p.shot("username");
  const name = `Hunt_${String(Date.now()).slice(-6)}`;
  await p.page.fill("#account-username", name);
  await p.see("[data-username-state=ok]");
  await p.tap("[data-account-username-continue]");
  await p.see("#dob-day");
  await p.shot("birthday");
  await p.page.selectOption("#dob-day", "14");
  await p.page.selectOption("#dob-month", "3");
  await p.page.selectOption("#dob-year", "1998");
  await p.tap("[data-account-dob-continue]");
  await p.see("#account-code");
  await p.shot("inbox");
  // The refresh everyone does while waiting for an email.
  await p.page.reload();
  await sleep(2500);
  await p.shot("inbox-after-refresh");
  if (!(await p.page.locator("#account-code").isVisible().catch(() => false))) h.fault("guest", "lost on refresh", "the code step is gone after a refresh", { text: (await p.text()).slice(0, 200) });
  await p.page.fill("#account-code", await code(email)).catch(() => undefined);
  await p.see("[data-account-screen=welcome]", 20_000);
  await p.strip("welcome", [0, 1200, 3000]);
  await p.tap("[data-account-done]", { quiet: true });
  await p.strip("home", [300, 1500, 3500]);
  h.say(`home: ${(await p.text()).slice(0, 300)}`);
  await p.dump();
}
