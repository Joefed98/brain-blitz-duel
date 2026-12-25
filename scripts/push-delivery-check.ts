/**
 * push-delivery-check (stars and notifications audit, 24 Dec 2026; docs/audit-dec24/stars-notifications.md findings 2,
 * 3 and 8): what happens to a notification that could not be sent, and who must not be sent one. The real notify code and
 * tournament tick on a local PostgreSQL with every migration applied; the push service is a stand-in, so nothing leaves
 * the machine (real phones are Joe's test).
 *
 * What it proves:
 * - a notification no device was sent uses up neither the day's cap nor its once-only key: the Daily reminder's next
 *   run sends it, once; one that reached a device keeps its place;
 * - a tournament reminder that failed is tried again until the event starts, and never after;
 * - a banned player is sent nothing, whatever the kind, until the ban ends;
 * - a tap with Joulz open reaches the link even where the worker can't move the window (finding 8).
 *
 *   bun scripts/push-delivery-check.ts
 */
import { createECDH, randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";

import { runReliability, uid } from "./fixtures/reliabilityHarness";

await runReliability("push-delivery-check", "a push that failed can still be sent, once, and a banned player is sent none.", async ({ check, section, q }) => {
  const web = await import("../src/lib/push/webPush.server");
  const push = await import("../src/lib/push/notify.server");
  const { DAILY_CAP } = await import("../src/lib/push/rules");
  const { adminDb } = await import("../src/lib/data/db.server");
  const tournaments = await import("../src/lib/tournaments/tournaments.server");
  const { scheduledEvent } = await import("../src/lib/tournaments/rules");
  (await import("../src/lib/push/audience.server")).setPushAudienceForChecks({ everyone: true, testers: [] });
  const client = await adminDb();
  const pair = await web.generateP256();
  web.setVapidPublicKeyForChecks(web.b64urlEncode(pair.publicPoint));
  process.env["VAPID_PRIVATE_KEY"] = web.b64urlEncode(pair.d);

  const [ANN, BEN, CAT] = [uid(1), uid(2), uid(3)] as const;
  for (const [u, name, n] of [[ANN, "Ann_Push", 1], [BEN, "Ben_Push", 2], [CAT, "Cat_Push", 3]] as const) {
    q(`INSERT INTO auth.users (id, is_anonymous, email) VALUES ('${u}', false, 'p${n}@example.test')`);
    q(`SELECT public.create_profile('${u}', '${name}', ${n}::smallint, DATE '1990-01-01', NULL)`);
    q(`INSERT INTO shop.testers (user_id, note) VALUES ('${u}', 'push-delivery-check') ON CONFLICT DO NOTHING`);
  }
  const device = (u: string, tag: string) => {
    const keys = createECDH("prime256v1");
    keys.generateKeys();
    q(`INSERT INTO public.push_subscriptions (user_id, endpoint, p256dh, auth, time_zone) VALUES ('${u}', 'https://fcm.googleapis.com/fcm/send/${tag}', '${web.b64urlEncode(keys.getPublicKey())}', '${web.b64urlEncode(randomBytes(16))}', 'Europe/London')`);
  };
  device(ANN, "ann-phone");
  device(ANN, "ann-tablet");
  device(BEN, "ben-phone");

  /** The push service: `answer` per endpoint (0: the network failed). */
  let answer: (endpoint: string) => number = () => 201;
  let sent: string[] = [];
  web.setPushFetchForChecks((async (url: string | URL | Request) => {
    const to = String(url).split("/").at(-1)!;
    const status = answer(to);
    if (status === 0) throw new TypeError("network");
    if (status < 300) sent.push(to);
    return new Response(null, { status });
  }) as typeof fetch);
  const logged = (u: string) => Number(q(`SELECT count(*) FROM public.notification_log WHERE user_id = '${u}'`));
  const reset = () => {
    q(`DELETE FROM public.notification_log`);
    sent = [];
    answer = () => 201;
  };
  const NOON = Date.UTC(2026, 11, 7, 12);
  const at = (nowMs: number) => ({ nowMs });

  await section("the Daily reminder", async () => {
    const day = { dedupeKey: "daily_streak:2026-12-07" };
    const evening = (h: number) => Date.UTC(2026, 11, 7, h, 41);
    for (const status of [503, 429, 0]) {
      reset();
      answer = () => status;
      check((await push.notify(client, ANN, "daily_streak", { streak: 4 }, { ...at(evening(19)), ...day })) === "failed" && logged(ANN) === 0, `19:41, the push service answers ${status || "nothing"}: failed, its place given back`);
      answer = () => 201;
      check((await push.notify(client, ANN, "daily_streak", { streak: 4 }, { ...at(evening(20)), ...day })) === "sent" && sent.length === 2, "20:41: sent");
      check((await push.notify(client, ANN, "daily_streak", { streak: 4 }, { ...at(evening(20) + 60_000), ...day })) === "duplicate" && sent.length === 2, "and once only");
    }
  });

  await section("the day's cap", async () => {
    reset();
    answer = () => 503;
    for (let i = 0; i < DAILY_CAP + 1; i++) check((await push.notifyFriendRequest(client, ANN, "Ben_Push", at(NOON + i))) === "failed", `failed send ${i + 1}`);
    answer = () => 201;
    for (let i = 0; i < DAILY_CAP; i++) check((await push.notifyFriendRequest(client, ANN, "Ben_Push", at(NOON + 1000 + i))) === "sent", `then ${i + 1} of the day's ${DAILY_CAP} is sent`);
    check((await push.notifyFriendRequest(client, ANN, "Ben_Push", at(NOON + 2000))) === "capped", "and the cap still holds");
  });

  await section("one device of two", async () => {
    reset();
    answer = (to) => (to === "ann-phone" ? 201 : 503);
    check((await push.notifyFriendRequest(client, ANN, "Ben_Push", at(NOON))) === "sent" && logged(ANN) === 1, "one device was told: sent, and it keeps its place");
  });

  await section("a tournament reminder", async () => {
    reset();
    const id = "arena:2026-12-07:1300";
    const ev = scheduledEvent(id)!;
    for (const u of [ANN, BEN]) await tournaments.enterEvent(client, u, { eventId: id, entry: "free" }, ev.startsAt - 3_600_000);
    const waiting = () => Number(q(`SELECT count(*) FROM public.tournament_reminders WHERE event_id = '${id}' AND notified_at IS NULL`));
    answer = (to) => (to.startsWith("ann") ? 201 : 503);
    await tournaments.runTournamentTick(client, ev.startsAt - 10 * 60_000);
    check(waiting() === 1 && sent.length === 2, `10 minutes before: Ann is told, Ben's failed and still waits (${waiting()})`);
    answer = () => 201;
    await tournaments.runTournamentTick(client, ev.startsAt - 5 * 60_000);
    check(waiting() === 0 && sent.filter((s) => s === "ben-phone").length === 1 && sent.length === 3, "5 minutes before: Ben is told, Ann not again");
    await tournaments.runTournamentTick(client, ev.startsAt - 4 * 60_000);
    check(sent.length === 3, "nobody is told twice");

    const late = "arena:2026-12-08:1300";
    const next = scheduledEvent(late)!;
    reset();
    answer = () => 503;
    await tournaments.enterEvent(client, BEN, { eventId: late, entry: "free" }, next.startsAt - 3_600_000);
    await tournaments.runTournamentTick(client, next.startsAt - 5 * 60_000);
    await tournaments.runTournamentTick(client, next.startsAt);
    answer = () => 201;
    await tournaments.runTournamentTick(client, next.startsAt + 5 * 60_000);
    check(sent.length === 0, "never tried again once the event has started");
  });

  await section("a banned player", async () => {
    const all = (nowMs: number) => [
      push.notifyFriendRequest(client, ANN, "Ben_Push", at(nowMs)),
      push.notifyFriendAccepted(client, ANN, "Ben_Push", at(nowMs)),
      push.notifyFriendChallenge(client, ANN, "Ben_Push", "QW3RTY", at(nowMs)),
      push.notifyRoomInvite(client, ANN, "Ben_Push", "AB2C", at(nowMs)),
      push.notifyTournamentStarting(client, ANN, "Evening Arena", "t9", at(nowMs)),
      push.notify(client, ANN, "daily_streak", { streak: 4 }, at(nowMs)),
    ];
    for (const [how, days] of [["a week's ban", "7"], ["a ban for good", "NULL"]] as const) {
      reset();
      q(`SELECT moderation.ban('Ann_Push', ${days})`);
      const outcomes = await Promise.all(all(NOON));
      check(outcomes.every((o) => o === "banned") && sent.length === 0 && logged(ANN) === 0, `${how}: none of the six kinds is sent (${outcomes.join()})`);
      check((await push.notifyFriendRequest(client, BEN, "Ann_Push", at(NOON))) === "sent", `${how}: another player is still sent theirs`);
      q(`SELECT moderation.unban('Ann_Push')`);
    }
    reset();
    check((await push.notifyFriendRequest(client, ANN, "Ben_Push", at(NOON))) === "sent", "the ban lifted: sent again");
    reset();
    q(`SELECT moderation.ban('Ann_Push', 7)`);
    q(`UPDATE moderation.player_state SET banned_until = now() - interval '1 minute' WHERE user_id = '${ANN}'`);
    check((await push.notifyFriendRequest(client, ANN, "Ben_Push", at(NOON))) === "sent", "a ban that has run out: sent again");
  });

  await section("a tap with Joulz open, where the worker can't move the window", async () => {
    const worker = new Map<string, (e: unknown) => void>();
    const page = new Set<(e: { data: unknown }) => void>();
    const went: string[] = [];
    const opened: string[] = [];
    const g = globalThis as unknown as Record<string, unknown>;
    const had = { window: g["window"], navigator: Object.getOwnPropertyDescriptor(globalThis, "navigator") };
    const location = { origin: "https://joulz.test", href: "https://joulz.test/practice", assign: (u: string) => void went.push(u) };
    g["window"] = { location };
    Object.defineProperty(globalThis, "navigator", {
      configurable: true,
      value: { serviceWorker: { addEventListener: (_: string, f: (e: { data: unknown }) => void) => page.add(f), removeEventListener: (_: string, f: (e: { data: unknown }) => void) => page.delete(f) } },
    });
    try {
      const { listenForNotificationOpen } = await import("../src/lib/push/pushClient");
      const stop = listenForNotificationOpen();
      const tell = (data: unknown) => page.forEach((f) => f({ data }));
      const self = {
        addEventListener: (k: string, f: (e: unknown) => void) => void worker.set(k, f),
        location: { origin: "https://joulz.test" },
        clients: { matchAll: async () => [{ url: "https://joulz.test/practice", focus: async () => {}, postMessage: tell }], openWindow: async (u: string) => void opened.push(u) },
      };
      new Function("self", readFileSync("src/lib/push/sw.push.js", "utf8"))(self);
      const wait: Promise<unknown>[] = [];
      worker.get("notificationclick")!({ notification: { close() {}, data: { link: "/duel/AB2C?notif=room_invite" } }, waitUntil: (p: Promise<unknown>) => wait.push(p) });
      await Promise.all(wait);
      check(went.join() === "https://joulz.test/duel/AB2C?notif=room_invite" && opened.length === 0, `the open page goes to the link (${went.join()})`);
      tell({ type: "NOTIFICATION_OPEN", link: "https://evil.example/x" });
      tell({ type: "VERSION", link: "/daily" });
      tell(null);
      check(went.length === 1, "a link off the site, or another message, moves nothing");
      stop();
      tell({ type: "NOTIFICATION_OPEN", link: "/daily" });
      check(went.length === 1, "and nothing after the page lets go");
    } finally {
      g["window"] = had.window;
      if (had.navigator) Object.defineProperty(globalThis, "navigator", had.navigator);
    }
  });

  web.setPushFetchForChecks(null);
});
