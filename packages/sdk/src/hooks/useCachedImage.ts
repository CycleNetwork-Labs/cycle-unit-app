import { useEffect, useState } from "react";

const objectUrlCache = new Map<string, string>();
const pendingCache = new Map<string, Promise<string>>();

function isCacheable(src: string): boolean {
  return /^https?:\/\//i.test(src);
}

async function fetchImageAsObjectUrl(src: string): Promise<string> {
  if (objectUrlCache.has(src)) {
    return objectUrlCache.get(src)!;
  }
  if (pendingCache.has(src)) {
    return pendingCache.get(src)!;
  }

  const promise = fetch(src)
    .then(async (response) => {
      if (!response.ok) {
        throw new Error(`Failed to load image: ${response.status}`);
      }
      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);
      objectUrlCache.set(src, objectUrl);
      pendingCache.delete(src);
      return objectUrl;
    })
    .catch((error) => {
      pendingCache.delete(src);
      throw error;
    });

  pendingCache.set(src, promise);
  return promise;
}

export function useCachedImage(src?: string): {
  cachedSrc?: string;
  isLoading: boolean;
  error: Error | null;
} {
  const [cachedSrc, setCachedSrc] = useState<string | undefined>(undefined);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    if (!src) {
      setCachedSrc(undefined);
      setIsLoading(false);
      setError(null);
      return;
    }

    if (!isCacheable(src)) {
      setCachedSrc(src);
      setIsLoading(false);
      setError(null);
      return;
    }

    if (objectUrlCache.has(src)) {
      setCachedSrc(objectUrlCache.get(src));
      setIsLoading(false);
      setError(null);
      return;
    }

    let cancelled = false;
    setIsLoading(true);
    setError(null);

    fetchImageAsObjectUrl(src)
      .then((objectUrl) => {
        if (!cancelled) {
          setCachedSrc(objectUrl);
          setIsLoading(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setCachedSrc(undefined);
          setIsLoading(false);
          setError(err instanceof Error ? err : new Error(String(err)));
        }
      });

    return () => {
      cancelled = true;
    };
  }, [src]);

  return {
    cachedSrc,
    isLoading,
    error,
  };
}
