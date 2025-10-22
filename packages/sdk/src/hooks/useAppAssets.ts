import { useEffect, useState } from "react";

import { fetchAppAssets } from "../lib/api";
import type { TokenWithChains } from "../types/token";
import type {
  UseAppAssetsOptions,
  UseAppAssetsResult,
} from "../types/hooks/useAppAssets";

const EMPTY_LIST: TokenWithChains[] = [];

type AssetCacheEntry = {
  tokens: TokenWithChains[];
};

const assetCache = new Map<string, AssetCacheEntry>();

export function useAppAssets(
  appId: string | undefined,
  options: UseAppAssetsOptions = {}
): UseAppAssetsResult {
  const { enabled = true } = options;

  const [tokens, setTokens] = useState<TokenWithChains[]>(() => {
    if (appId && assetCache.has(appId)) {
      return assetCache.get(appId)!.tokens;
    }
    return EMPTY_LIST;
  });
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    if (!enabled || !appId) {
      setIsLoading(false);
      return;
    }

    let isActive = true;
    const controller = new AbortController();
    const currentAppId = appId;

    const cached = assetCache.get(currentAppId);
    if (cached) {
      setTokens(cached.tokens);
      setIsLoading(false);
      setError(null);
      return () => {
        controller.abort();
      };
    }

    async function load() {
      setIsLoading(true);
      setError(null);

      try {
        const assets = await fetchAppAssets({
          appId: currentAppId!,
          signal: controller.signal,
        });
        if (!isActive) {
          return;
        }
        assetCache.set(currentAppId, { tokens: assets });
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
  }, [appId, enabled]);

  return {
    tokens,
    isLoading,
    error,
  };
}
