import { createFileRoute, useRouter } from "@tanstack/react-router";

import { backOrHome } from "@/lib/nav/appBack";
import { TermsScreen } from "@/components/beta/TermsScreen";
import { APP_NAME } from "@/lib/brand";

export const Route = createFileRoute("/terms")({
  ssr: false,
  head: () => ({
    meta: [
      { title: `${APP_NAME} beta terms` },
      {
        name: "description",
        content: `The ${APP_NAME} early-access beta terms, in plain English.`,
      },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: TermsPage,
});

/** /terms: the beta terms (Profile → settings links here); as at every other entrance, I agree and Not now until this device has agreed. */
function TermsPage() {
  const router = useRouter();
  const back = () => backOrHome(router as never, "/profile");
  return <TermsScreen onAgree={back} onDecline={back} />;
}
