import { createFileRoute, useRouter } from "@tanstack/react-router";
import { lazy, Suspense, useCallback, useEffect, useState } from "react";

import { LoadFailed } from "@/components/app/LoadFailed";
import { PhoneShell } from "@/components/duel/PhoneShell";
import { OnlineOnly } from "@/components/offline/OnlineOnly";
import { EmptyState, SkeletonPage } from "@/design/components";
import { APP_NAME } from "@/lib/brand";
import type { SharedMoment } from "@/lib/rated/story";
import { openShared } from "@/lib/rated/storyApi";
import { linkHead } from "@/lib/share/linkHead";

// The clip brings the replay engine: it loads with an opened link, never with the app.
const SharedMomentPage = lazy(() => import("@/components/story/SharedMomentPage").then((m) => ({ default: m.SharedMomentPage })));

/**
 * /m/<code> (30 Dec 2026; docs/rated/story.md): a best moment someone chose to share. Anyone with the link opens it, with
 * no account; it shows the moment, the sharer's name and disc, the opponent only where they were named, and nothing else
 * of either account. Its button plays the same deal, on the one game challenge's own page.
 */
export const Route = createFileRoute("/m/$code")({
  ssr: false,
  head: ({ params }) => ({
    meta: [{ title: `${APP_NAME} moment` }, ...linkHead("moment", `/m/${params.code}`), { name: "robots", content: "noindex" }],
  }),
  component: MomentLink,
});

function MomentLink() {
  return (
    <OnlineOnly body="Shared moments need a connection. Practice still works.">
      <MomentLinkScreen />
    </OnlineOnly>
  );
}

function MomentLinkScreen() {
  const router = useRouter();
  const { code } = Route.useParams();
  const [found, setFound] = useState<SharedMoment | null | "failed" | undefined>(undefined);
  const load = useCallback(() => {
    setFound(undefined);
    void openShared(code).then((r) => setFound(r.busy ? "failed" : r.found));
  }, [code]);
  useEffect(load, [load]);
  const home = () => void router.navigate({ to: "/" });
  return (
    <PhoneShell skin="profile" bare results>
      {found === undefined ? (
        <SkeletonPage label="Loading the moment" rows={5} />
      ) : found === "failed" ? (
        <LoadFailed title="Couldn’t open this moment" body="Check your signal, then try again." onRetry={load} />
      ) : found === null ? (
        <EmptyState layout="page" heading={1} title="This link has ended" body="The moment it showed isn’t shared any more." action={{ label: `Play ${APP_NAME}`, onClick: home }} />
      ) : (
        <Suspense fallback={<SkeletonPage label="Loading the moment" rows={5} />}>
          <SharedMomentPage shared={found} onPlay={() => (found.challenge ? void router.navigate({ to: "/c/$code", params: { code: found.challenge } }) : home())} />
        </Suspense>
      )}
    </PhoneShell>
  );
}
