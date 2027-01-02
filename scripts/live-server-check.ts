/**
 * live-server-check (docs/live/go-live.md): the live server's switch never guesses which copy of Joulz it is for, says it every time, and
 * sends that copy's names and nothing else. The real scripts, with stand-ins on this machine for git, curl, Cloudflare and Supabase;
 * nothing leaves it.
 *
 *  1. No copy, or an unknown one: refused before anything is asked or sent. The same for the rehearsal and the two-phone pages.
 *  2. Each copy's deploy names its own Worker and address, whole, after the copy's name is typed; anything else typed changes nothing.
 *  3. joulz.uk only ever gets a clean, latest main; the test copy any clean commit that is on GitHub.
 *  4. The secret and the route are joulz.uk's alone: one value for both Workers, the same each time, never printed, never changed while
 *     matches are let in; the route is added and taken away, and somebody else's is left alone.
 *
 *   bun scripts/live-server-check.ts
 */
import { chmodSync, existsSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { checker } from "./live-field-prove";
import { askLine } from "./live-real";

const check = checker("live-server-check");
const dir = mkdtempSync(join(tmpdir(), "live-server-check-"));
const SENT = join(dir, "sent.txt");
const stub = (name: string, body: string): void => {
  writeFileSync(join(dir, name), `#!/usr/bin/env bash\n${body}\n`);
  chmodSync(join(dir, name), 0o755);
};
stub("bunx", `echo "$PWD $*" >> "${SENT}"`);
stub("sleep", "exit 0");
stub("curl", `case "$*" in *write-out*|*http_code*) printf 200 ;; *) printf '{"v":1,"on":true,"games":[]}' ;; esac`);
// GitHub's main is "aaa"; HEAD, whether it is clean and whether it is on GitHub are the test's.
stub("git", `case "$*" in
  "rev-parse --show-toplevel") echo "${process.cwd()}" ;;
  "rev-parse HEAD") echo "\${T_HEAD:-aaa}" ;;
  "rev-parse origin/main") echo aaa ;;
  "status --porcelain") echo -n "\${T_DIRTY:-}" ;;
  "ls-remote --heads origin") printf 'aaa\\trefs/heads/main\\n%s\\trefs/heads/x\\n' "\${T_PUSHED-bbb}" ;;
esac`);

/* Cloudflare, Supabase and the site. */
const DATABASE_KEY = "sb_secret_abcdefghijklmnopqrstuvwx";
const world = { on: false, calls: [] as string[], secrets: {} as Record<string, string>, routes: [] as { id: string; pattern: string; script: string }[], deny: "", keys: [{ name: "default", type: "secret", api_key: DATABASE_KEY }] };
const server = Bun.serve({
  hostname: "127.0.0.1", port: 0,
  websocket: { message() {} },
  async fetch(req, self) {
    const { pathname, search } = new URL(req.url);
    if (pathname === "/live/field/ws" && self.upgrade(req)) return undefined;
    if (pathname.startsWith("/live/")) return Response.json({ on: world.on });
    world.calls.push(`${req.method} ${pathname}${search}`);
    if (pathname.startsWith("/v1/projects/")) return Response.json(world.keys);
    const say = (result: unknown) => Response.json({ success: true, result });
    if (world.deny && pathname.includes(world.deny)) return Response.json({ success: false, errors: [{ message: "Authentication error" }] }, { status: 403 });
    const worker = /workers\/scripts\/([^/]+)\/secrets$/.exec(pathname)?.[1];
    if (worker) return (world.secrets[worker] = ((await req.json()) as { text: string }).text), say({});
    if (pathname.endsWith("/zones")) return say([{ id: "z1", name: "joulz.uk" }]);
    if (req.method === "POST") return world.routes.push({ id: "r1", ...((await req.json()) as { pattern: string; script: string }) }), say({});
    if (req.method === "DELETE") return (world.routes = world.routes.filter((r) => !pathname.endsWith(r.id))), say({});
    return say(world.routes);
  },
});

interface Ran {
  code: number;
  said: string;
  sent: string[];
}
const TOKENS = { CLOUDFLARE_API_TOKEN: "cf-token-never-shown", CLOUDFLARE_ACCOUNT_ID: "acc1", SUPABASE_ACCESS_TOKEN: "sb-token-never-shown", SUPABASE_PROJECT_REF: "abcdefghijklmnopqrst" };
async function run(command: string[], { typed = "", env = {} }: { typed?: string; env?: Record<string, string> } = {}): Promise<Ran> {
  rmSync(SENT, { force: true });
  const p = Bun.spawn(command, { env: { ...process.env, ...TOKENS, PATH: `${dir}:${process.env["PATH"]}`, HOME: dir, LIVE_CLOUDFLARE_STANDIN: `http://127.0.0.1:${server.port}`, ...env }, stdin: new Blob([typed]), stdout: "pipe", stderr: "pipe" });
  const [out, err, code] = await Promise.all([new Response(p.stdout).text(), new Response(p.stderr).text(), p.exited]);
  const said = out + err;
  if (Object.values(TOKENS).some((v) => v.includes("never") && said.includes(v)) || said.includes(DATABASE_KEY) || Object.values(world.secrets).some((v) => said.includes(v))) check(false, `a key was printed by ${command.slice(1).join(" ")}`);
  return { code, said, sent: existsSync(SENT) ? readFileSync(SENT, "utf8").trim().split("\n") : [] };
}
const live = (words: string, options?: Parameters<typeof run>[1]) => run(["bash", "scripts/live-server.sh", ...words.split(" ").filter(Boolean)], options);

/* 1. */
for (const words of ["", "on", "off", "look", "drain", "joulz", "live on", "https://joulz.uk on", "TEST on", "production off"]) {
  const r = await live(words, { typed: "joulz.uk\n" });
  check(r.code === 1 && /say which copy first/.test(r.said) && !r.sent.length, `"${words}": refused, and nothing sent`);
}
for (const words of ["test", "joulz.uk", "test onn", "joulz.uk off show", "test on loudly"]) check((await live(words)).code === 1, `"${words}": refused`);
const rehearse = await run(["bun", "scripts/live-rehearse.ts"]);
const elsewhere = await run(["bun", "scripts/live-rehearse.ts", "--at=https://joulz.example"]);
check([rehearse, elsewhere].every((r) => r.code === 1 && /Say which copy: .*test\.joulz\.uk.*joulz\.uk/.test(r.said)), "the rehearsal takes no copy by itself, nor any other address");
const pages = await run(["bun", "scripts/live-rally-play.ts"], { env: { LIVE_AT: "https://joulz.example" } });
check(pages.code === 1 && /Say which copy/.test(pages.said), "nor do the two-phone pages");
const noKey = await run(["bun", "scripts/live-rehearse.ts", "--at=https://joulz.uk"]);
check(noKey.code === 1 && /REAL joulz\.uk/.test(noKey.said) && /live-server\.sh joulz\.uk key/.test(noKey.said), "it says which copy it is pointed at, and how to get that one's secret");
const here = `http://127.0.0.1:${server.port}`;
check((await askLine(here, "field")) === null && /doesn't open from this machine/.test((await askLine(here, "crowd")) ?? ""), "before a rehearsal it tries a live line, and says so when this machine's network won't have one");

/* 2. */
const copies = [["test", "joulz-live-test", "https://test.joulz.uk", /the TEST copy\. joulz\.uk is not touched/], ["joulz.uk", "joulz-live", "https://joulz.uk", /the REAL joulz\.uk/]] as const;
for (const [copy, worker, site, says] of copies) {
  const sends = (r: Ran, mode: string, show: string): boolean =>
    r.sent.length === 1 && r.sent[0]!.endsWith(`--name ${worker} --var LIVE_FIELD:${mode} --var LIVE_CROWD:${mode} --var LIVE_SHOW:${show} --var APP_SETTLE_URL:${site}/api/live/settle`) && r.sent[0]!.includes("/workers/live wrangler@");
  const on = await live(`${copy} on show`, { typed: `${copy}\n` });
  check(on.code === 0 && says.test(on.said) && on.said.includes(`${site}/live/`) && sends(on, "on", "on"), `${copy} on show: said, and sent to ${worker} alone`);
  check(sends(await live(`${copy} drain`, { typed: `${copy}\n` }), "drain", "off") && sends(await live(`${copy} off`, { typed: `${copy}\n` }), "off", "off"), `${copy}: drain and off the same way`);
  const dry = await live(`${copy} on --dry-run`);
  check(dry.code === 0 && says.test(dry.said) && dry.sent.length === 1 && dry.sent[0]!.includes("deploy --dry-run"), `${copy}: a dry run is a dry run`);
  const other = copies.find(([name]) => name !== copy)![0];
  for (const typed of ["", "yes\n", `${other}\n`]) {
    const r = await live(`${copy} on`, { typed });
    check(r.code === 1 && !r.sent.length && /not confirmed/.test(r.said), `${copy}: ${JSON.stringify(typed)} typed instead of its name changes nothing`);
  }
  const look = await live(`${copy} look`);
  check(look.code === 0 && !look.sent.length && says.test(look.said) && /Two-player matches: ON/.test(look.said), `${copy} look: says which, and changes nothing`);
  const bare = await live(`${copy} on`, { typed: `${copy}\n`, env: { CLOUDFLARE_API_TOKEN: "" } });
  check(bare.code === 1 && !bare.sent.length && /CLOUDFLARE_API_TOKEN isn't set/.test(bare.said), `${copy}: without the token it says so, and never asks for a browser`);
}

/* 3. */
const go = (copy: string, env: Record<string, string>) => live(`${copy} on`, { typed: `${copy}\n`, env });
check((await go("joulz.uk", { T_HEAD: "bbb" })).sent.length === 0 && (await go("test", { T_HEAD: "bbb" })).sent.length === 1, "a branch goes to the test copy, never to joulz.uk");
check((await go("test", { T_HEAD: "bbb", T_PUSHED: "" })).sent.length === 0, "nor one that isn't on GitHub");
check((await go("joulz.uk", { T_DIRTY: " M x" })).sent.length === 0 && (await go("test", { T_DIRTY: " M x" })).sent.length === 0, "nor changed files, to either");

/* 4. */
for (const word of ["secret", "route", "unroute", "key"]) {
  const r = await live(`test ${word}`, { typed: "test\n" });
  check(r.code === 1 && /deploy-test\.sh/.test(r.said), `test ${word}: refused, with who does it`);
}
const real = (word: string, options: Parameters<typeof run>[1] = {}) => live(`joulz.uk ${word}`, { typed: "joulz.uk\n", ...options });
check(world.calls.length === 0, "nothing so far has asked Cloudflare or Supabase for anything");
check((await real("secret --dry-run")).code === 0 && (await real("route --dry-run")).code === 0 && world.calls.length === 0, "nor does a dry run");
world.on = true;
const running = await real("secret");
check(running.code === 1 && /Turn it off first/.test(running.said) && !Object.keys(world.secrets).length, "the secret isn't changed while matches are let in");
world.on = false;
const made = await real("secret");
const first = { ...world.secrets };
check(made.code === 0 && Object.keys(first).sort().join() === "joulz,joulz-live" && first["joulz"] === first["joulz-live"] && /^[0-9a-f]{64}$/.test(first["joulz"] ?? ""), `one secret for the live server and the app (${Object.keys(first).join(", ")})`);
await real("secret");
check(world.secrets["joulz"] === first["joulz"], "another session makes the same one");
const wrote = await live("joulz.uk key");
const file = join(dir, ".joulz", "live-joulz.uk.env");
check(wrote.code === 0 && readFileSync(file, "utf8") === `LIVE_HMAC_KEY=${first["joulz"]}\n` && (statSync(file).mode & 0o777) === 0o600 && !existsSync(join(dir, ".joulz", "live.env")), "and it can be written for the rehearsal, in a file of its own that only this user reads");
world.keys = [{ name: "a", type: "secret", api_key: DATABASE_KEY }, { name: "b", type: "secret", api_key: `${DATABASE_KEY}2` }];
check((await real("secret")).code === 1 && world.secrets["joulz"] === first["joulz"], "several database keys and none the default one: it doesn't guess");
const added = await real("route");
check(added.code === 0 && JSON.stringify(world.routes) === JSON.stringify([{ id: "r1", pattern: "joulz.uk/live/*", script: "joulz-live" }]), "the route leads joulz.uk/live/* to the live server");
check((await real("route")).code === 0 && world.routes.length === 1, "asked twice, it is there once");
check((await real("unroute")).code === 0 && world.routes.length === 0 && (await real("unroute")).code === 0, "and it is taken away again");
world.routes = [{ id: "r9", pattern: "joulz.uk/live/*", script: "somebody-else" }];
check((await real("route")).code === 1 && (await real("unroute")).code === 1 && world.routes.length === 1, "a route that leads elsewhere is left alone");
world.deny = "/zones";
const denied = await real("route");
check(denied.code === 1 && /Workers Routes, Edit/.test(denied.said), "a token that isn't allowed to: it says what to allow");

server.stop(true);
rmSync(dir, { recursive: true, force: true });
check.report();
process.exit(0);
