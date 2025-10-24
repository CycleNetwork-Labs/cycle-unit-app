import { useEffect, useMemo, useState } from "react";
import type { Chain } from "viem";
import { FALLBACK_WAGMI_CHAINS, resolveAvailableWagmiChains } from "cycle-unit";

import { isAbortError, resolveErrorMessage } from "../lib/errors";

interface UseAdminAvailableChainsResult {
  chains: readonly [Chain, ...Chain[]];
  isLoading: boolean;
  error: string | null;
}

const DEFAULT_ERROR_MESSAGE = "Unable to resolve available chains.";

/**
 * Compare two chain arrays for equality (based on chain ID)
 */
function areChainsEqual(a: readonly Chain[], b: readonly Chain[]): boolean {
  if (a.length !== b.length) {
    return false;
  }
  return a.every((chain, index) => chain.id === b[index].id);
}

export function useAdminAvailableChains(
  apiBaseUrl: string
): UseAdminAvailableChainsResult {
  const [chainsState, setChainsState] = useState<readonly [Chain, ...Chain[]]>(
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
        // Only update state when chain list actually changes, avoiding unnecessary re-renders
        setChainsState((prev) => {
          if (areChainsEqual(prev, resolvedChains)) {
            return prev;
          }
          return resolvedChains;
        });
      })
      .catch((cause) => {
        if (!isMounted || isAbortError(cause)) {
          return;
        }
        setChainsState((prev) => {
          if (areChainsEqual(prev, FALLBACK_WAGMI_CHAINS)) {
            return prev;
          }
          return FALLBACK_WAGMI_CHAINS;
        });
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

  // Use useMemo to stabilize chains reference, only return new reference when chain list actually changes
  const chains = useMemo(() => chainsState, [chainsState]);

  return { chains, isLoading, error };
}
