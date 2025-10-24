import type { Chain } from "viem";
import * as wagmiChains from "wagmi/chains";

import { cycleSailboat } from "../integrations/wagmi/chains/cycle";

import { FALLBACK_WAGMI_CHAINS } from "../integrations/wagmi/config";
import { fetchCommonChainIds } from "./api";

type ResolveOptions = {
  signal?: AbortSignal;
  baseUrl: string;
};

const KNOWN_CHAINS: Chain[] = [...collectKnownChains(), cycleSailboat];
const KNOWN_CHAIN_MAP = new Map<number, Chain>(
  KNOWN_CHAINS.map((chain) => [chain.id, chain])
);

const cachedChainsMap = new Map<string, readonly [Chain, ...Chain[]]>();
const pendingChainsMap = new Map<
  string,
  Promise<readonly [Chain, ...Chain[]]>
>();

export async function resolveAvailableWagmiChains(
  options: ResolveOptions
): Promise<readonly [Chain, ...Chain[]]> {
  const cacheKey = options.baseUrl;

  const cached = cachedChainsMap.get(cacheKey);
  if (cached) {
    return cached;
  }

  let pending = pendingChainsMap.get(cacheKey);
  if (!pending) {
    pending = fetchAndResolveChains(options.baseUrl, options.signal)
      .then((chains) => {
        cachedChainsMap.set(cacheKey, chains);
        return chains;
      })
      .catch((error) => {
        if (isAbortError(error)) {
          throw error;
        }
        cachedChainsMap.set(cacheKey, FALLBACK_WAGMI_CHAINS);
        return FALLBACK_WAGMI_CHAINS;
      })
      .finally(() => {
        pendingChainsMap.delete(cacheKey);
      });
    pendingChainsMap.set(cacheKey, pending);
  }

  return pending;
}

async function fetchAndResolveChains(
  baseUrl: string,
  signal: AbortSignal | undefined
): Promise<readonly [Chain, ...Chain[]]> {
  const chainIds = await fetchCommonChainIds({ baseUrl, signal });
  const matchedChains = dedupeChains(
    chainIds
      .map((id) => KNOWN_CHAIN_MAP.get(id))
      .filter((chain): chain is Chain => Boolean(chain))
  );

  if (matchedChains.length === 0) {
    return FALLBACK_WAGMI_CHAINS;
  }

  const merged = dedupeChains([...matchedChains, ...FALLBACK_WAGMI_CHAINS]);
  return toNonEmptyTuple(merged);
}

function collectKnownChains(): Chain[] {
  const chains: Chain[] = [];
  for (const candidate of Object.values(wagmiChains)) {
    if (isChainLike(candidate)) {
      chains.push(candidate as Chain);
    }
  }
  return chains;
}

function dedupeChains(chains: readonly Chain[]): Chain[] {
  const unique = new Map<number, Chain>();
  for (const chain of chains) {
    if (!unique.has(chain.id)) {
      unique.set(chain.id, chain);
    }
  }
  return Array.from(unique.values());
}

function toNonEmptyTuple(
  chains: readonly Chain[]
): readonly [Chain, ...Chain[]] {
  if (chains.length === 0) {
    return FALLBACK_WAGMI_CHAINS;
  }
  const [first, ...rest] = chains;
  return [first, ...rest] as const;
}

function isAbortError(error: unknown): error is DOMException {
  return error instanceof DOMException && error.name === "AbortError";
}

function isChainLike(candidate: unknown): boolean {
  if (!candidate || typeof candidate !== "object") {
    return false;
  }
  const maybeChain = candidate as { id?: unknown; rpcUrls?: unknown };
  return typeof maybeChain.id === "number" && maybeChain.rpcUrls !== undefined;
}
