import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useEffect, useState } from "react";

import { SaveProgressOffer } from "@/components/account/SaveProgress";
import { goToTab } from "@/components/app/AppTabBar";
import { CareerHead } from "@/components/career/CareerParts";
import { PhoneShell } from "@/components/duel/PhoneShell";
import { OnlineOnly } from "@/components/offline/OnlineOnly";
import { SquadScreen } from "@/components/squad/SquadScreen";
import { EmptyState, SkeletonPage } from "@/design/components";
import { useAccount } from "@/lib/account/accountApi";
import { useMyBadges } from "@/lib/badges/badgesApi";
import { APP_NAME } from "@/lib/brand";
import { refreshIdentity, saveSlot, useMyIdentity } from "@/lib/identity/identityApi";
import { recordIdentityEvent } from "@/lib/identity/identityEvents";
import { useShopOn } from "@/lib/identity/shopSwitch";
import { backOrHome } from "@/lib/nav/appBack";
import { cachedPass, usePass } from "@/lib/pass/passApi";
import { useRatedPlayOpen } from "@/lib/rated/ratedApi";
import { squadGames, squadMembers } from "@/lib/squad/squad";

/** /squad (27 Dec 2026; docs/cast/README.md): who you play as, Captain Joulz or one of the cast you own. Reached from You. */
export const Route = createFileRoute("/squad")({
  ssr: false,
  head: () => ({
    meta: [{ title: `${APP_NAME} squad` }, { name: "description", content: `Pick who you play as on ${APP_NAME}.` }, { name: "robots", content: "noindex" }],
  }),
  component: SquadPage,
});

function SquadPage() {
  return (
    <OnlineOnly body="Your squad needs a connection. Practice still works.">
      <SquadRoute />
    </OnlineOnly>
  );
}

function SquadRoute() {
  const router = useRouter();
  const account = useAccount();
  const identity = useMyIdentity();
  const { badges } = useMyBadges();
  const open = useRatedPlayOpen();
  const shopOpen = useShopOn();
  const pass = usePass(shopOpen || cachedPass(account.kind === "account" ? account.playerNumber : null));
  const [offer, setOffer] = useState(false);
  const isAccount = account.kind === "account";
  const [failed, setFailed] = useState(false);
  const read = () => {
    setFailed(false);
    void refreshIdentity().then((me) => setFailed(!me.live));
  };
  // Read as the page opens, also when it was read before: a character earned since is here the first time it is looked for.
  useEffect(() => {
    if (isAccount) read();
  }, [isAccount]);
  const back = () => backOrHome(router as never, "/profile");
  const progress = {
    placed: badges?.account ? (badges.progress["placed"] ?? 0) : 0,
    shopOpen,
    // The pass sits in the Shop tab: open where that is, unless the server has said it is closed.
    passOpen: shopOpen && pass.state !== "closed",
    passLevel: pass.state === "open" ? pass.view.level : null,
  };
  return (
    <PhoneShell skin="profile" bare results slate>
      {isAccount && !identity.live && failed ? (
        <div className="sq-page">
          <CareerHead title="Squad" onBack={back} />
          <EmptyState layout="card" tone="alert" title="Couldn’t load it" body="Your squad didn’t load. Try again." action={{ label: "Try again", onClick: read }} />
        </div>
      ) : account.kind === "unknown" || (isAccount && !identity.live) ? (
        <SkeletonPage label="Loading your squad" rows={5} />
      ) : (
        <SquadScreen
          members={squadMembers(identity, progress)}
          games={squadGames()}
          guest={!isAccount}
          onBack={back}
          onPlayAs={async (member) => {
            const answer = await saveSlot("character", member.item);
            if (answer.ok) return null;
            recordIdentityEvent({ event: "equip_refused", slot: "character", reason: answer.reason });
            return answer.message;
          }}
          onRanked={open ? () => goToTab(router, "profile", "tournaments") : undefined}
          onShop={(member) => void router.navigate({ to: "/shop", search: { item: member.item! } })}
          onPass={() => void router.navigate({ to: "/shop", search: { part: "pass" } })}
          onAccount={() => setOffer(true)}
        />
      )}
      {offer ? <SaveProgressOffer onClose={() => setOffer(false)} /> : null}
    </PhoneShell>
  );
}
