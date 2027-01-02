/**
 * connect-tv-check (2 Jan 2027, docs/rooms-tv-jan2.md): Connect a TV's server, on a real database. No browser.
 *
 *  1. The words, the square's address and the reader of it (src/lib/tv/pair/scan/decode.ts): turned, tilted, noisy, and never a wrong code.
 *  2. Pairing: a code opens nothing by itself, only the TV's own secret is given the room, only by someone seated in a room let in.
 *  3. Wrong is cheap: refusals in words, two phones at once, the same code twice, a code run out, a TV turned off.
 *  4. Undone: who may let a TV go, and that nothing it held works after.
 *  5. Shut: with the switch off, or the door, or another host, nothing is opened and the old way is untouched.
 *
 *   bun scripts/connect-tv-check.ts
 */
import qrcode from "qrcode-generator";

import { APP_URL } from "../src/config/appUrl";
import { setCheckOverride } from "../src/lib/checkOverride";
import { claimRefusalLine, lostWords, pairLink, roomTvLink, scannedTvCode, type ClaimRefusal, type PairClaim, type PairOpen, type PairPoll, type RoomTvStatus } from "../src/lib/tv/pair/pair";
import { decodeSquare, type GreyFrame } from "../src/lib/tv/pair/scan/decode";
import type { TvAnswer } from "../src/lib/tv/tv";
import { lobby, roomCheck, uid, withRoomHarness } from "./room-checks-lib";

const t = roomCheck("connect-tv-check", "Connect a TV: a code that opens nothing by itself, one TV a room, wrong is cheap, undone at once, and shut unless let in.");
const { check, section } = t;

/* ------------------------------------------------------------ 1. words and square */
{
  check(scannedTvCode(pairLink("K7R4MX")) === "K7R4MX", "the TV's own square is read");
  for (const no of [roomTvLink("K7R4MX"), "K7R4MX", "https://example.com/tv?pair=K7R4MX", `${APP_URL}.example.com/tv?pair=K7R4MX`, `${APP_URL}/tv?pair=K7R4MX&x=1`, `${APP_URL}/tv?pair=K7R4M0`, ""]) check(scannedTvCode(no) === null, `and nothing else is: ${no || "(empty)"}`);
  const lines = (["code", "late", "taken", "seat", "off", "busy"] as ClaimRefusal[]).map(claimRefusalLine);
  check(new Set(lines).size === 6 && lines.every((l) => !/…|error|invalid/i.test(l)), "every refusal has its own plain words");
  check(lostWords("party", true, 3, true).title === "Party paused" && lostWords("party", true, 3, true).next === "Round 3 carries on when the TV is back.", "a Party round that waits for its TV says so");
  check(lostWords("party", true, 3).title === "Party continues", "and until rounds do wait, nothing says they do");
  check(lostWords("mixed", false, 3, true).title === "Mixed continues" && lostWords("classic", false, 3, true).title === "Classic continues" && lostWords(null, false, 3, true).title === "Classic continues", "a round on the phones goes on");

  // One fixed stream of looks at a square: size, turn, tilt, noise and blur.
  let s = 7;
  const rnd = () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648;
  const look = (text: string, hard: number): GreyFrame => {
    const qr = qrcode(0, "M");
    qr.addData(text);
    qr.make();
    const n = qr.getModuleCount();
    const W = 420;
    const scale = 4.5 + rnd() * 5;
    const turn = (rnd() - 0.5) * hard;
    const tilt = (rnd() - 0.5) * 0.6 * hard;
    const [c, d, cx, cy] = [Math.cos(turn), Math.sin(turn), 180 + rnd() * 60, 180 + rnd() * 60];
    let grey: Float32Array = new Float32Array(W * W);
    for (let y = 0; y < W; y++)
      for (let x = 0; x < W; x++) {
        const k = 1 + (tilt * (x - cx)) / W;
        const [X, Y] = [(x - cx) / k, (y - cy) / k];
        const u = (X * c + Y * d) / scale + n / 2;
        const v = (-X * d + Y * c) / scale + n / 2;
        const on = u >= -3 && v >= -3 && u < n + 3 && v < n + 3;
        const dark = on && u >= 0 && v >= 0 && u < n && v < n && qr.isDark(Math.floor(v), Math.floor(u));
        grey[y * W + x] = (on ? (dark ? 45 : 195) : 50) + (x / W) * 35;
      }
    if (rnd() < 0.5) {
      const b = new Float32Array(grey);
      for (let y = 1; y < W - 1; y++) for (let x = 1; x < W - 1; x++) b[y * W + x] = (grey[y * W + x]! * 4 + grey[y * W + x - 1]! + grey[y * W + x + 1]! + grey[(y - 1) * W + x]! + grey[(y + 1) * W + x]!) / 8;
      grey = b;
    }
    const noise = rnd() * 40;
    return { width: W, height: W, grey: Uint8Array.from(grey, (g) => Math.max(0, Math.min(255, g + (rnd() - 0.5) * noise))) };
  };
  let read = 0;
  let wrong = 0;
  for (let i = 0; i < 150; i++) {
    const text = pairLink(Array.from({ length: 6 }, () => "ABCDEFGHJKMNPQRSTUVWXYZ23456789"[Math.floor(rnd() * 31)]).join(""));
    const got = decodeSquare(look(text, i % 3 === 0 ? 1.4 : 0.6));
    if (got === text) read++;
    else if (got !== null) wrong++;
  }
  check(wrong === 0, `the phone's own reader never reads a square wrong (${wrong} of 150)`);
  check(read >= 140, `and reads it in nearly every look (${read} of 150)`);
  check(decodeSquare({ width: 200, height: 200, grey: Uint8Array.from({ length: 40_000 }, () => rnd() * 255) }) === null, "noise is not a code");
}

/* ------------------------------------------------------------ 2 to 5. on the database */
const [JOE, BO, OUT, ELSE, GUEST] = [uid(1), uid(2), uid(3), uid(4), uid(5)];
await withRoomHarness(t, "connect-tv-check", [JOE, BO, OUT, ELSE, GUEST], async (h) => {
  const { q, call, token } = h;
  const fns = await import("../src/lib/tv/pair/pair.functions");
  const tvFns = await import("../src/lib/tv/tv.functions");
  const openTv = async () => (await call(fns.pairOpenFn, undefined, undefined as never)) as PairOpen;
  const poll = async (tv: { code: string; secret: string }) => (await call(fns.pairPollFn, { code: tv.code, secret: tv.secret }, undefined as never)) as PairPoll;
  const claim = async (roomId: string, code: string, by: string) => (await call(fns.pairClaimFn, { roomId, code }, token(by))) as PairClaim;
  const drop = async (roomId: string, by: string) => (await call(fns.dropRoomTvFn, { roomId }, token(by))) as { ok: boolean };
  const status = async (roomId: string, by: string) => (await call(fns.roomTvStatusFn, { roomId }, token(by))) as RoomTvStatus;
  const view = async (code: string) => (await call(tvFns.tvViewFn, { code }, undefined as never)) as TvAnswer;
  const rows = () => Number(q("SELECT count(*) FROM public.tv_pairings"));
  const refused = (a: PairClaim) => (a.ok ? "ok" : a.reason);

  const mine = await lobby(h, JOE, [BO]);
  const theirs = await lobby(h, ELSE, [GUEST]);

  await section("shut", async () => {
    check(JSON.stringify(await openTv()) === '{"ok":false,"reason":"off"}', "the switch off: no code is made");
    setCheckOverride("__DUELZ_ROOM_FEATURES__", ["tv"]);
    check(JSON.stringify(await openTv()) === '{"ok":false,"reason":"off"}' && rows() === 0, "the switch on and the door shut: no code is made");
    q(`UPDATE public.room_features SET open = true WHERE feature = 'tv'`);
    q(`UPDATE public.live_door SET open = true, hosts = ARRAY['${JOE}']::uuid[]`);
  });

  const tv = (await openTv()) as Extract<PairOpen, { ok: true }>;
  await section("pairing", async () => {
    check(tv.ok && /^[A-HJKMNP-Z2-9]{6}$/.test(tv.code) && tv.secret.length === 48, `a TV let in gets a code and a secret (${tv.ok ? tv.code : "none"})`);
    check((await poll(tv)).state === "waiting", "it waits");
    check(!q(`SELECT secret_hash FROM public.tv_pairings`).includes(tv.secret), "the secret is not stored");
    check((await view(tv.code)).ok === false, "the code on the screen is no room's TV code");
    check((await poll({ code: tv.code, secret: "0".repeat(48) })).state === "gone", "without the secret it says nothing");
    for (const [who, what] of [[OUT, "someone in no room"], [GUEST, "someone in another room"]] as const) check(refused(await claim(mine.roomId, tv.code, who)) === "seat", `${what} can't give it this room`);
    check(refused(await claim(theirs.roomId, tv.code, ELSE)) === "off", "a room hosted by anyone else is not let in");
    check(refused(await claim(mine.roomId, tv.code === "AAAAAA" ? "BBBBBB" : "AAAAAA", JOE)) === "code", "a wrong code: no TV is showing it");
    check((await poll(tv)).state === "waiting", "and the TV is still waiting after all of those");
    const ok = await claim(mine.roomId, tv.code.toLowerCase(), BO);
    check(ok.ok && ok.host === "Host", "any player of the room can give it the room");
    const got = await poll(tv);
    check(got.state === "room" && got.host === "Host" && got.tvCode !== tv.code, "the TV is told its room, by its own TV code");
    const shown = got.state === "room" ? await view(got.tvCode) : null;
    check(shown?.ok === true && shown.roomCode === mine.roomCode, "and that code opens the room as it always did");
    check((await status(mine.roomId, JOE)).tv === "on", "its phones see the TV on");
  });

  await section("wrong is cheap", async () => {
    const before = await poll(tv);
    check((await claim(mine.roomId, tv.code, JOE)).ok && JSON.stringify(await poll(tv)) === JSON.stringify(before), "the same code again, by another player: yes, and nothing changes");
    const second = (await openTv()) as Extract<PairOpen, { ok: true }>;
    check((await claim(mine.roomId, second.code, JOE)).ok, "a second TV takes the room over");
    check((await poll(tv)).state === "gone" && (await poll(second)).state === "room", "and the first goes back to waiting: one TV a room");
    if (before.state === "room") check((await view(before.tvCode)).ok === false, "what the first one held opens nothing");
    const late = (await openTv()) as Extract<PairOpen, { ok: true }>;
    q(`UPDATE public.tv_pairings SET expires_at = now() - interval '1 second' WHERE code = '${late.code}'`);
    check(refused(await claim(mine.roomId, late.code, JOE)) === "late" && (await poll(late)).state === "gone", "a code run out says so, and its TV asks for a new one");
    const dark = (await openTv()) as Extract<PairOpen, { ok: true }>;
    q(`UPDATE public.tv_pairings SET seen_at = now() - interval '60 seconds' WHERE code = '${dark.code}'`);
    check(refused(await claim(mine.roomId, dark.code, JOE)) === "late", "a TV turned off with its code up is given nothing");
    check((await poll(second)).state === "room", "and the room's own TV stays on through both");
    // Another of his rooms, and two phones at the same moment.
    const other = await lobby(h, JOE, [OUT]);
    check(refused(await claim(other.roomId, second.code, JOE)) === "taken", "a TV with a room on it can't be taken by another");
    const fresh = (await openTv()) as Extract<PairOpen, { ok: true }>;
    const both = await Promise.all([claim(mine.roomId, fresh.code, BO), claim(other.roomId, fresh.code, OUT)]);
    check(both.filter((a) => a.ok).length === 1, "two rooms at once: one wins");
    const won = both[0]!.ok ? mine : other;
    const now = await poll(fresh);
    const seen = now.state === "room" ? await view(now.tvCode) : null;
    check(seen?.ok === true && seen.roomCode === won.roomCode, "and the TV shows the one that won");
    await drop(won.roomId, JOE);
  });

  await section("undone", async () => {
    const one = (await openTv()) as Extract<PairOpen, { ok: true }>;
    await claim(mine.roomId, one.code, JOE);
    const held = await poll(one);
    if (held.state !== "room") return check(false, "the TV has its room");
    await view(held.tvCode);
    check((await status(mine.roomId, BO)).mine === false && (await drop(mine.roomId, BO)).ok === false && (await poll(one)).state === "room", "a guest who didn't connect it can't take it off");
    check((await drop(mine.roomId, OUT)).ok === false, "nor anyone outside");
    check((await status(mine.roomId, JOE)).mine && (await drop(mine.roomId, JOE)).ok, "the host can");
    check((await poll(one)).state === "gone" && (await view(held.tvCode)).ok === false && (await status(mine.roomId, JOE)).tv === "none", "the TV is told, its code opens nothing, and the phones see none");
    const two = (await openTv()) as Extract<PairOpen, { ok: true }>;
    await claim(mine.roomId, two.code, BO);
    check((await drop(mine.roomId, BO)).ok, "whoever connected it can take it off too");
  });

  await section("lost", async () => {
    const one = (await openTv()) as Extract<PairOpen, { ok: true }>;
    await claim(mine.roomId, one.code, JOE);
    const held = await poll(one);
    if (held.state !== "room") return check(false, "the TV has its room");
    await view(held.tvCode);
    q(`UPDATE public.room_tv_codes SET last_seen_at = now() - interval '60 seconds' WHERE code = '${held.tvCode}'`);
    check((await status(mine.roomId, BO)).tv === "lost", "a TV that stops asking is lost");
    await view(held.tvCode);
    check((await status(mine.roomId, BO)).tv === "on", "and is back by itself when it asks again");
    await drop(mine.roomId, JOE);
    // Today's way: a code typed on a laptop, closed when they've finished with it.
    const old = (await call(tvFns.tvCodeFn, { roomId: mine.roomId }, token(BO))) as { code: string };
    check((await view(old.code)).ok, "the old way still opens the room");
    q(`UPDATE public.room_tv_codes SET last_seen_at = now() - interval '60 seconds' WHERE code = '${old.code}'`);
    check((await status(mine.roomId, BO)).tv === "none", "and one that was only ever opened that way is not news when it closes");
  });

  await section("kept to itself", async () => {
    const { data, error } = await h.device(JOE).from("tv_pairings" as never).select("*");
    check(!!error || (data ?? []).length === 0, "phones can't read the pairings");
    q("UPDATE public.tv_pairings SET expires_at = now() - interval '1 minute'");
    const last = (await openTv()) as Extract<PairOpen, { ok: true }>;
    check(rows() === 1, "old ones are cleared as a new one is made");
    await claim(mine.roomId, last.code, JOE);
    setCheckOverride("__DUELZ_ROOM_FEATURES__", []);
    const [o, p, c, d, s] = [await openTv(), await poll(last), await claim(mine.roomId, last.code, JOE), await drop(mine.roomId, JOE), await status(mine.roomId, JOE)];
    check(!o.ok && p.state === "gone" && !c.ok && !d.ok && s.tv === "none", "switched off again, every one of them does nothing");
    setCheckOverride("__DUELZ_ROOM_FEATURES__", undefined);
  });
});

t.finish();
