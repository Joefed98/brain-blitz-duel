/**
 * An account waiting to be deleted says so wherever it is signed in (27 Dec 2026): signing in alone doesn't keep it, so the
 * tab pages open with when it goes and the button that stops it, until it is kept. PhoneShell's tab pages draw it; the
 * panel loads only for such an account.
 */
import { lazy, Suspense } from "react";

import { useAccount } from "@/lib/account/accountApi";

const DeletionPanel = lazy(() => import("./AccountSettings").then((m) => ({ default: m.DeletionPanel })));

export function DeletionNotice() {
  const account = useAccount();
  if (account.kind !== "account" || !account.deletion) return null;
  return (
    <Suspense fallback={null}>
      <div className="acct-notice">
        <DeletionPanel username={account.username} purgeAt={account.deletion.purgeAt} gold={false} />
      </div>
    </Suspense>
  );
}
