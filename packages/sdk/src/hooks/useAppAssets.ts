import { useEffect, useMemo, useState } from "react";

import { fetchAppAssets } from "../lib/api";
import type { TokenWithChains } from "../types/token";
import type {
  UseAppAssetsOptions,
  UseAppAssetsResult,
} from "../types/hooks/useAppAssets";
import { isAbortError, toError } from "../lib/utils";

const EMPTY_LIST: TokenWithChains[] = [];

type AssetCacheEntry = {
  tokens: TokenWithChains[];
};

const assetCache = new Map<string, AssetCacheEntry>();

export function useAppAssets(
  appId: string | undefined,
  options: UseAppAssetsOptions
): UseAppAssetsResult {
  const { enabled = true, baseUrl } = options;
  const cacheKey = useMemo(() => {
    if (!appId) {
      return null;
    }
    return `${baseUrl}:${appId}`;
  }, [appId, baseUrl]);

  const [tokens, setTokens] = useState<TokenWithChains[]>(() => {
    if (cacheKey && assetCache.has(cacheKey)) {
      return assetCache.get(cacheKey)!.tokens;
    }
    return EMPTY_LIST;
  });
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    if (!enabled || !appId || !cacheKey) {
      setIsLoading(false);
      setError(null);
      return;
    }

    let isActive = true;
    const controller = new AbortController();

    const currentCacheKey = cacheKey;
    const currentAppId = appId;

    const cached = assetCache.get(currentCacheKey);
    if (cached) {
      setTokens(cached.tokens);
      setIsLoading(false);
      setError(null);
      return () => {
        isActive = false;
        controller.abort();
      };
    }

    async function load() {
      if (!currentAppId) {
        return;
      }
      setIsLoading(true);
      setError(null);

      try {
        const assets = await fetchAppAssets({
          appId: currentAppId,
          baseUrl,
          signal: controller.signal,
        });
        if (!isActive) {
          return;
        }
        assetCache.set(currentCacheKey, { tokens: assets });
        setTokens(assets);
      } catch (err) {
        if (!isActive) {
          return;
        }
        if (isAbortError(err)) {
          return;
        }
        setTokens(EMPTY_LIST);
        setError(toError(err));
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
  }, [appId, baseUrl, cacheKey, enabled]);

  return {
    tokens,
    isLoading,
    error,
  };
}
