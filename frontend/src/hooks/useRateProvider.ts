import { useSearchParams } from "react-router-dom";

import type { RateProvider } from "../lib/types";
import { useAuth } from "./useAuth";

type RateProviderChoice = {
  provider: RateProvider;
  /** False while the signed-in user is still loading, so the page doesn't fetch the wrong source */
  isReady: boolean;
};

/**
 * The rate source for pages that can show either provider. A source in the URL wins, so shared
 * links and the source buttons keep working. Without one, signed-in users get their default
 * source and visitors get Bank Indonesia.
 */
export function useRateProvider(): RateProviderChoice {
  const [params] = useSearchParams();
  const { user, isLoading } = useAuth();

  const fromUrl = params.get("provider");
  if (fromUrl === "BI" || fromUrl === "ECB") {
    return { provider: fromUrl, isReady: true };
  }
  return { provider: user?.default_provider ?? "BI", isReady: !isLoading };
}
