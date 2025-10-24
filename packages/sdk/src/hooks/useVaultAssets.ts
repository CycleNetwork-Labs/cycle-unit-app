import { useEffect, useState } from "react";

import { fetchVaultAssets } from "../lib/api";
import type { TokenWithChains } from "../types/token";
import type {
  UseVaultAssetsOptions,
  UseVaultAssetsResult,
} from "../types/hooks";

const EMPTY_LIST: TokenWithChains[] = [];

export function useVaultAssets(
  vault: string,
  options: UseVaultAssetsOptions
): UseVaultAssetsResult {
  const { enabled = true, baseUrl } = options;

  const [tokens, setTokens] = useState<TokenWithChains[]>(EMPTY_LIST);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    if (!enabled || !vault) {
      setTokens(EMPTY_LIST);
      setIsLoading(false);
      setError(null);
      return;
    }

    let isActive = true;
    const controller = new AbortController();

    async function load() {
      setIsLoading(true);
      setError(null);

      try {
        const assets = await fetchVaultAssets({
          vault,
          baseUrl,
          signal: controller.signal,
        });
        if (!isActive) {
          return;
        }
        setTokens(assets);
      } catch (err) {
        if (!isActive) {
          return;
        }
        if ((err as Error).name === "AbortError") {
          return;
        }
        setTokens(EMPTY_LIST);
        setError(err as Error);
      } finally {
        if (isActive) {
          setIsLoading(false);
        }
      }
    }

    load();

    return () => {
      isActive = false;
      controller.abort();
    };
  }, [vault, enabled, baseUrl]);

  return {
    tokens,
    isLoading,
    error,
  };
}
