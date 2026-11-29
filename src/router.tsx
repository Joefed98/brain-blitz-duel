import { QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { installRouteTransitions } from "./components/transitions/routeTransitions";
import { routeTree } from "./routeTree.gen";

export const getRouter = () => {
  const queryClient = new QueryClient();

  const router = createRouter({
    routeTree,
    context: { queryClient },
    scrollRestoration: true,
    defaultPreloadStaleTime: 0,
  });

  // Light crossfades between the app's own browsing screens (Lane D, src/components/transitions/): decided per navigation.
  installRouteTransitions(router);

  return router;
};
