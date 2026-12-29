/** The live Worker in Cloudflare's own runtime for the room checks: started, stopped and started again on one storage, with scripted phones and TVs on real sockets. A tool, not a check. */
import { spawn, type ChildProcess } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
export const until = async (ok: () => boolean, ms: number): Promise<boolean> => {
  for (const end = Date.now() + ms; Date.now() < end; await sleep(20)) if (ok()) return true;
  return ok();
};

/** `wrangler dev` on a local port of its own. Nothing is deployed and no account is used. */
export class LocalWorker {
  readonly port = 19_900 + Math.floor(Math.random() * 600);
  readonly base = `http://127.0.0.1:${this.port}/live`;
  readonly persist = mkdtempSync(join(tmpdir(), "live-rooms-"));
  log = "";
  private child: ChildProcess | null = null;

  async start(vars: string[]): Promise<void> {
    const child = spawn("bunx", ["wrangler@4.153.0", "dev", "--config", "wrangler.jsonc", "--ip", "127.0.0.1", "--port", String(this.port), "--persist-to", this.persist, "--log-level", "warn", ...vars.flatMap((v) => ["--var", v])], {
      cwd: join(import.meta.dir, "..", "workers", "live"), detached: true, stdio: ["ignore", "pipe", "pipe"], env: { ...process.env, WRANGLER_SEND_METRICS: "false", CI: "1", NO_COLOR: "1" },
    });
    child.stdout?.on("data", (d) => (this.log += String(d)));
    child.stderr?.on("data", (d) => (this.log += String(d)));
    this.child = child;
    for (const end = Date.now() + 90_000; Date.now() < end && child.exitCode === null; await sleep(150)) if ((await fetch(`${this.base}/health`).catch(() => null))?.ok) return;
    throw new Error(`wrangler dev did not start:\n${this.log.slice(-3000)}`);
  }

  async stop(): Promise<void> {
    const pid = this.child?.pid;
    this.child = null;
    if (!pid) return;
    for (const signal of ["SIGTERM", "SIGKILL"] as const) {
      try {
        process.kill(-pid, signal);
      } catch {
        return;
      }
      for (const end = Date.now() + 5_000; Date.now() < end; await sleep(100)) if (!(await fetch(`${this.base}/health`).catch(() => null))) return;
    }
  }

  async end(): Promise<void> {
    await this.stop();
    rmSync(this.persist, { recursive: true, force: true });
  }

  /** The processor time the Worker's own runtime (workerd) has used so far, ms. Linux only. */
  cpuMs(): number {
    let ticks = 0;
    for (const pid of readdirSync("/proc").filter((p) => /^\d+$/.test(p))) {
      try {
        const stat = readFileSync(`/proc/${pid}/stat`, "utf8");
        const rest = stat.slice(stat.lastIndexOf(")") + 2).split(" ");
        if (Number(rest[2]) === this.child?.pid && stat.includes("(workerd)")) ticks += Number(rest[11]) + Number(rest[12]);
      } catch {
        // It ended meanwhile.
      }
    }
    return ticks * 10;
  }
}

/** A socket that says its ticket first, keeps what it was sent and counts it. */
export class Line<M extends { m: string }> {
  readonly got: M[] = [];
  chars = 0;
  sent = 0;
  code: number | null = null;
  readonly ws: WebSocket;
  constructor(url: string, hello: string | null, private readonly onMessage?: (raw: string) => void) {
    this.ws = new WebSocket(url.replace("http", "ws"));
    this.ws.onopen = () => hello && this.say(hello);
    this.ws.onmessage = (e) => {
      const raw = String(e.data);
      this.chars += raw.length;
      if (raw.startsWith("{")) this.got.push(JSON.parse(raw) as M);
      this.onMessage?.(raw);
    };
    this.ws.onclose = (e) => (this.code = e.code);
  }
  say(raw: string): void {
    if (this.ws.readyState !== WebSocket.OPEN) return;
    this.sent++;
    this.ws.send(raw);
  }
}
