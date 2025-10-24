import { useEffect, useState } from "react";
import type { Chain } from "viem";
import {
  FALLBACK_WAGMI_CHAINS,
  resolveAvailableWagmiChains,
} from "cycle-unit";

import { isAbortError, resolveErrorMessage } from "../lib/errors";

interface UseAdminAvailableChainsResult {
  chains: readonly [Chain, ...Chain[]];
  isLoading: boolean;
  error: string | null;
}

const DEFAULT_ERROR_MESSAGE = "Unable to resolve available chains.";

export function useAdminAvailableChains(
  apiBaseUrl: string
): UseAdminAvailableChainsResult {
  const [chains, setChains] = useState<readonly [Chain, ...Chain[]]>(
    FALLBACK_WAGMI_CHAINS
  );
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;
    const controller = new AbortController();

    setIsLoading(true);
    setError(null);

    resolveAvailableWagmiChains({
      baseUrl: apiBaseUrl,
      signal: controller.signal,
    })
      .then((resolvedChains) => {
        if (!isMounted) {
          return;
        }
        setChains(resolvedChains);
      })
      .catch((cause) => {
        if (!isMounted || isAbortError(cause)) {
          return;
        }
        setChains(FALLBACK_WAGMI_CHAINS);
        setError(resolveErrorMessage(cause, DEFAULT_ERROR_MESSAGE));
      })
      .finally(() => {
        if (isMounted) {
          setIsLoading(false);
        }
      });

    return () => {
      isMounted = false;
      controller.abort();
    };
  }, [apiBaseUrl]);

  return { chains, isLoading, error };
}
