import { backOrHome } from "@/lib/nav/appBack";

/** Back from one of Profile's pages: the page before, or Profile when it was opened directly. */
export function backToProfile(router: { history: { back(): void }; navigate(opts: never): unknown }): void {
  backOrHome(router as never, "/profile");
}
