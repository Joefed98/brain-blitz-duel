/** Journeys audit (Dec 2026), report only: a room link opened by a stranger in each room state, on the LOCAL harness.
 *  A host makes a room through the app; the state is then set in the local database (psql), never on joulz.uk. */
import { execFileSync } from "node:child_process";
import { open, closeBrowser, PHONE } from "./journeys-lib";
const q = (sql: string) => execFileSync("/tmp/claude-0/s/324785093332/scratchpad/q.sh", [sql], { encoding: "utf8" }).trim();
const TERMS = "localStorage.setItem('duelz-terms:v1', JSON.stringify({agreedAt: new Date().toISOString(), version: 1}))";
const host = await open(PHONE, { init: TERMS });
await host.go("/rooms");
await host.page.getByLabel("Display name").fill("Host").catch(() => {});
await host.tap("Create a room");
for (let i = 0; i < 30 && !/\/duel\//.test(host.page.url()); i++) await host.wait(500);
const code = host.page.url().match(/duel\/([A-Z0-9]+)/)?.[1];
console.log("room", code);
await host.shot("s1-room-host-lobby");
const states: [string, string][] = [
  ["lobby", ""],
  ["full", `update duels set max_players = 1 where room_code='${code}'`],
  ["inprogress", `update duels set max_players = 16, status='in_progress', phase='puzzle', current_round=1, phase_started_at=now() where room_code='${code}'`],
  ["finished", `update duels set status='finished', phase='finished' where room_code='${code}'`],
  ["disbanded", `update duels set disbanded_at=now() where room_code='${code}'`],
];
for (const [name, sql] of states) {
  if (sql) console.log(name, q(sql));
  const s = await open(PHONE);
  await s.go(`/duel/${code}`);
  const steps: string[] = [];
  let a = await s.audit(name);
  steps.push(`start: ${a.headings.join(" | ")} :: ${a.buttons.join(" | ")}`);
  await s.shot(`s1-room-${name}-0`);
  if (await s.tap("I agree", { timeout: 3000 })) {
    await s.wait(2500);
    a = await s.audit(name);
    steps.push(`after terms: ${a.headings.join(" | ")} :: ${a.buttons.join(" | ")}`);
    await s.shot(`s1-room-${name}-1`);
  }
  const text = (await s.visible()).replace(/\n/g, " / ").slice(0, 500);
  console.log(`\n=== ${name}\n${steps.join("\n")}\ntext: ${text}`);
  for (const n of s.notes) console.log("NOTE", n.kind, n.text);
  if (name === "lobby") {
    // Join as the stranger and see the lobby.
    const join = await s.tap(/^join/i, { timeout: 3000 });
    await s.wait(2500);
    const b = await s.audit("joined");
    console.log(`join tapped=${join}: ${b.headings.join(" | ")} :: ${b.buttons.join(" | ")}\ntext: ${(await s.visible()).replace(/\n/g, " / ").slice(0, 400)}`);
    await s.shot("s1-room-lobby-2");
  }
  await s.ctx.close();
}
await closeBrowser();
