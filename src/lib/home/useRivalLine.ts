/**
 * Home's rival line on the phone (stage 10 PR 10.7): asked once an app open per account (the boards change every few
 * minutes), held in memory only; the device keeps only whether the last answer had a line (playCards.ts `rival`), so
 * the next visit reserves its space before the first paint and never draws an old name. A guest is never asked.
 */
import { useEffect, useState } from "react";

import { readPlayCards, writePlayCards } from "@/lib/playCards";

import type { RivalLine } from "./rival";

export interface RivalState {
  /** False until the answer (or that there is none) is known. */
  settled: boolean;
  line: RivalLine | null;
}

let answered: { account: string; line: RivalLine | null } | null = null;
let asking: { account: string; promise: Promise<RivalLine | null> } | null = null;

function ask(account: string): Promise<RivalLine | null> {
  if (asking?.account === account) return asking.promise;
  const promise = import("./rival.functions")
    .then(({ rivalLineFn }) => rivalLineFn())
    .then((answer) => {
      // Too many tries: no line this time, and the next open asks again.
      if (!answer || "busy" in answer) return null;
      answered = { account, line: answer.line ?? null };
      return answered.line;
    })
    .catch(() => null)
    .finally(() => {
      if (answered?.account !== account) asking = null;
    });
  asking = { account, promise };
  return promise;
}

function remember(hasLine: boolean): void {
  if (readPlayCards().rival !== hasLine) writePlayCards({ rival: hasLine });
}

/** The line for this account (`accountId`), none for a guest (`null`), and `undefined` while the account is unknown. */
export function useRivalLine(accountId: string | null | undefined): RivalState {
  const known = accountId && answered?.account === accountId ? answered.line : undefined;
  const [state, setState] = useState<RivalState>(
    known !== undefined ? { settled: true, line: known } : { settled: accountId === null, line: null },
  );
  useEffect(() => {
    if (accountId === undefined) return;
    if (accountId === null) {
      remember(false);
      setState({ settled: true, line: null });
      return;
    }
    if (answered?.account === accountId) {
      setState({ settled: true, line: answered.line });
      return;
    }
    let live = true;
    void ask(accountId).then((line) => {
      if (!live) return;
      remember(!!line);
      setState({ settled: true, line });
    });
    return () => {
      live = false;
    };
  }, [accountId]);
  return state;
}
