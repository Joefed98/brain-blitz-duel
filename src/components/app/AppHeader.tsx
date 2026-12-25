import { createContext, useContext, type ReactNode } from "react";

import { AppWordmark } from "@/components/brand/AppWordmark";
import { AvatarButton } from "@/components/nav/AvatarButton";
import { useNavPlacement } from "@/components/nav/navigation";

import { CoinCounter, useCoinCount } from "./CoinCounter";

/**
 * The main screens' header (Prompt R, 23 Oct 2026; the navigation step and the components step, 14 Nov 2026): the
 * player's avatar top left (AvatarButton: Profile for an account, the save-your-progress sheet for a guest) and the
 * page's title (`title`, the page's one h1). Joe, 14 Nov 2026: no wordmark (the brand stays on the launch screen and in
 * More) and no sound or music controls (they live in Settings and each game's own menu). An account's coin counter
 * (CoinCounter) stays on the right where the Shop switch is on, and a page may add one control there (`action`,
 * Profile's settings). Drawn by PhoneShell on every screen with `tabs`. Where the rail is drawn (a computer, a
 * sideways tablet) the rail carries the avatar, so the header is the title alone (no data-app-header). The header
 * takes no theme scope of its own (no .jz-nav), so the title is always the page's own text colour. A page may put one
 * item after the avatar and title through HeaderLead (Home's Daily streak, phase 2 step 3), on the phone header only.
 *
 * The Final platform design (Joe, 24 Dec 2026) is the look now: Home (no title) has the logo on the left and the
 * player (avatar and name) with the coins on the right; every other tab its title on the left, coins and its own
 * control on the right, no avatar (You is one tab away).
 */
export const HeaderLead = createContext<ReactNode>(null);

export function AppHeader({ title, action }: { title?: string | undefined; action?: ReactNode }) {
  const lead = useContext(HeaderLead);
  const placement = useNavPlacement();
  const coins = useCoinCount();
  if (placement === "rail") {
    if (!title) return action ?? null;
    const heading = (
      <h1 data-page-title className="jz-rail-title">
        {title}
      </h1>
    );
    return action ? (
      <div className="flex items-center justify-between gap-2">
        {heading}
        {action}
      </div>
    ) : (
      heading
    );
  }
  if (!title)
    return (
      <header data-app-header className="jz-header jz-nav-header hp-topbar">
        {/* Still: the charge-in is the launch screen's, and it can't be in the server's page (a hydration mismatch). */}
        <AppWordmark still />
        <span className="hp-topbar-player">
          <AvatarButton size={32} />
          {lead ?? null}
          {coins === null ? null : <CoinCounter />}
          {action}
        </span>
      </header>
    );
  return (
    <header data-app-header className="jz-header jz-nav-header">
      <span className="jz-nav-header-left">
        <h1 data-page-title className="jz-page-title">
          {title}
        </h1>
        {lead ?? null}
      </span>
      {coins === null && !action ? null : (
        <span className="jz-header-tools">
          {coins === null ? null : <CoinCounter />}
          {action}
        </span>
      )}
    </header>
  );
}
