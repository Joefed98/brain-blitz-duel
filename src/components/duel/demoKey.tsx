import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { setDevDisplayKey } from "@/lib/devDisplay";

import { checkDemoKeyFn } from "@/lib/duel/practice.functions";

/*
 * The intro-demo key (dev only, ?dev=1&key=…), moved out of SaveDemoButton.tsx (speed fix F1, Dec 2026): the Games
 * list and a room read it on every visit, and SaveDemoButton.tsx imports every game's reveal renderer.
 */

const STORE = "duelz-dev-demo-key";

/** Reads ?dev=1&key=… once, remembers it for this tab, and keeps it on the address. */
function readDevKey(): string | null {
  if (typeof window === "undefined") return null;
  const params = new URLSearchParams(window.location.search);
  let key = params.get("dev") === "1" ? params.get("key") : null;
  try {
    if (key) sessionStorage.setItem(STORE, key);
    else if (params.get("dev") === "1" || !params.has("dev")) key = sessionStorage.getItem(STORE);
  } catch {
    /* storage unavailable */
  }
  if (key && (params.get("dev") !== "1" || params.get("key") !== key)) {
    params.set("dev", "1");
    params.set("key", key);
    window.history.replaceState(window.history.state, "", `${window.location.pathname}?${params}`);
  }
  return key;
}

export type DemoKeyStatus = "none" | "checking" | "accepted" | "refused" | "failed";

/**
 * Practice-page hook: the verified intro-demo key, or null, plus the check's
 * status. Depends only on ?dev=1 and the key — never on screen size or input
 * type. Re-checks when the page is restored from the back-forward cache.
 */
export function useDemoKey(): { key: string | null; status: DemoKeyStatus } {
  const [key, setKey] = useState<string | null>(null);
  const [status, setStatus] = useState<DemoKeyStatus>("none");
  const check = useServerFn(checkDemoKeyFn);
  useEffect(() => {
    let generation = 0;
    const run = () => {
      const request = ++generation;
      setDevDisplayKey(null);
      setKey(null);
      const k = readDevKey();
      if (!k) {
        setKey(null);
        setStatus(new URLSearchParams(window.location.search).get("dev") === "1" ? "refused" : "none");
        return;
      }
      setStatus("checking");
      check({ data: { key: k } })
        .then((r) => {
          if (request !== generation) return;
          setDevDisplayKey(r.ok ? k : null);
          setKey(r.ok ? k : null);
          setStatus(r.ok ? "accepted" : "refused");
        })
        .catch((error) => {
          if (request !== generation) return;
          setDevDisplayKey(null);
          setKey(null);
          console.error("[intro demo] key check failed", error);
          setStatus("failed");
        });
    };
    run();
    const onShow = (e: PageTransitionEvent) => {
      if (e.persisted) run();
    };
    window.addEventListener("pageshow", onShow);
    window.addEventListener("popstate", run);
    return () => { generation++; setDevDisplayKey(null); window.removeEventListener("pageshow", onShow); window.removeEventListener("popstate", run); };
  }, [check]);
  return { key, status };
}

/** One-line dev status, shown whenever ?dev=1 is on the address. */
export function DevKeyStatus({ status }: { status: DemoKeyStatus }) {
  if (status === "none") return null;
  const text =
    status === "checking" ? "Dev: checking key…" : status === "accepted" ? "Dev: key accepted" : status === "refused" ? "Dev: key refused" : "Dev: check failed";
  return <p className="font-mono jz-text-caption uppercase tracking-widest text-muted-foreground">{text}</p>; // design-lint-ignore: moved unchanged (F1)
}

