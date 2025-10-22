import { useCallback, useMemo } from "react";
import { useAccount, useBalance } from "wagmi";
import { formatUnits, isAddress, type Address } from "viem";

import type { SupportedChain, TokenWithChains } from "../types/token";

interface UseTokenBalanceArgs {
  token?: TokenWithChains | null;
  chain?: SupportedChain | null;
}

interface UseTokenBalanceResult {
  formatted: string;
  normalized: string;
  decimals: number | null;
  isLoading: boolean;
  error: Error | null;
  refetch: () => Promise<void>;
}

export function useTokenBalance(
  { token, chain }: UseTokenBalanceArgs
): UseTokenBalanceResult {
  const { address } = useAccount();
  const chainId = chain?.chainId;

  const tokenAddress = useMemo(() => {
    if (chain?.contractAddress && isAddress(chain.contractAddress)) {
      return chain.contractAddress as Address;
    }
    if (token?.address && isAddress(token.address)) {
      return token.address as Address;
    }
    if (token?.value && isAddress(token.value)) {
      return token.value as Address;
    }
    return undefined;
  }, [chain?.contractAddress, token?.address, token?.value]);

  const hasChainId = typeof chainId === "number" && Number.isFinite(chainId);
  const enabled = Boolean(address) && hasChainId;

  const balanceQuery = useBalance({
    address,
    chainId: hasChainId ? chainId : undefined,
    token: tokenAddress,
    query: {
      enabled,
      staleTime: 30_000,
    },
  });

  const decimals =
    balanceQuery.data?.decimals ?? chain?.decimals ?? token?.decimals ?? null;

  const normalized = useMemo(() => {
    if (balanceQuery.data) {
      const data = balanceQuery.data;
      try {
        const unitDecimals = data.decimals ?? chain?.decimals ?? token?.decimals ?? 18;
        return trimNumericString(formatUnits(data.value, unitDecimals));
      } catch {
        return trimNumericString(data.formatted);
      }
    }

    if (token?.balance) {
      return trimNumericString(token.balance);
    }

    return "0";
  }, [balanceQuery.data, token?.balance, token?.decimals]);

  const refetchBalance = balanceQuery.refetch;

  const refetch = useCallback(async () => {
    try {
      await refetchBalance({ throwOnError: false });
    } catch {
      // Ignore refetch errors; UI will rely on next polling interval.
    }
  }, [refetchBalance]);

  return {
    formatted: normalized,
    normalized,
    decimals,
    isLoading: balanceQuery.isLoading || balanceQuery.isFetching,
    error: (balanceQuery.error as Error) ?? null,
    refetch,
  };
}

function trimNumericString(value: string): string {
  if (!value) {
    return "0";
  }
  const trimmed = value.trim();
  if (trimmed === "" || trimmed === "-") {
    return "0";
  }
  if (!trimmed.includes(".")) {
    return trimmed;
  }
  const withoutTrailingZeros = trimmed
    .replace(/(\.\d*?[1-9])0+$/, "$1")
    .replace(/\.0+$/, "");
  const normalized = withoutTrailingZeros.replace(/^-0(?:\.0+)?$/, "0");
  if (normalized === "" || normalized === "-") {
    return "0";
  }
  return normalized;
}
