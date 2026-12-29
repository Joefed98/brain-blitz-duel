import { createFileRoute, useRouter } from "@tanstack/react-router";

import { PrivacyScreen } from "@/components/beta/PrivacyScreen";
import { APP_NAME } from "@/lib/brand";
import { backOrHome } from "@/lib/nav/appBack";

export const Route = createFileRoute("/privacy")({
  ssr: false,
  head: () => ({
    meta: [
      { title: `Your privacy on ${APP_NAME}` },
      { name: "description", content: `What ${APP_NAME} collects, who sees it, how long it is kept and how to delete it.` },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: PrivacyPage,
});

/** /privacy: a draft (PrivacyScreen), linked from Settings; the terms and sign-up open the same page in place. */
function PrivacyPage() {
  const router = useRouter();
  return <PrivacyScreen onBack={() => backOrHome(router as never, "/settings")} />;
}
