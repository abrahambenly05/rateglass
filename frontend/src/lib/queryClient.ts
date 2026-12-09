import { QueryClient } from "@tanstack/react-query";

// One client for the whole app. Route loaders use it too, so they can start fetching a page's
// data while the page's code is still downloading.
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 5 * 60 * 1000, retry: 1 },
  },
});
