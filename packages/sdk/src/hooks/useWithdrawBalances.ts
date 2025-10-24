import { useCallback, useEffect, useRef, useState } from "react";
import { formatUnits } from "viem";

import { fetchWithdrawBalances } from "../lib/api";
import { isAbortError, toError } from "../lib/utils";
import type { WithdrawBalanceItem } from "../types/api";
import type {
  UseWithdrawBalancesOptions,
  UseWithdrawBalancesResult,
  WithdrawTokenBalance,
} from "../types/hooks/useWithdrawBalances";

const EMPTY_BALANCES: WithdrawTokenBalance[] = [];

export function useWithdrawBalances(
  userAddress: string | undefined,
  options: UseWithdrawBalancesOptions
): UseWithdrawBalancesResult {
  const { enabled = true, baseUrl } = options;

  const [balances, setBalances] =
    useState<WithdrawTokenBalance[]>(EMPTY_BALANCES);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const trimmedAddress = userAddress?.trim() ?? "";
  const shouldFetch = enabled && trimmedAddress.length > 0;

  const latestAddressRef = useRef<string | null>(null);

  useEffect(() => {
    latestAddressRef.current = shouldFetch ? trimmedAddress : null;
  }, [shouldFetch, trimmedAddress]);

  const mapToBalance = useCallback(
    (item: WithdrawBalanceItem): WithdrawTokenBalance | null => {
      const tokenAmountRaw = toBigIntSafe(item.tokenAmount);
      const feeAmountRaw = toBigIntSafe(item.feeAmount);

      if (tokenAmountRaw === null || feeAmountRaw === null) {
        return null;
      }

      const tokenAmountFormatted = formatWithDecimals(
        tokenAmountRaw,
        item.tokenDecimals
      );
      const feeAmountFormatted = formatWithDecimals(
        feeAmountRaw,
        item.feeDecimals
      );

      return {
        tokenSymbol: item.tokenSymbol,
        tokenDecimals: item.tokenDecimals,
        tokenAmountRaw,
        tokenAmountFormatted,
        feeSymbol: item.feeSymbol,
        feeDecimals: item.feeDecimals,
        feeAmountRaw,
        feeAmountFormatted,
      };
    },
    []
  );

  const loadBalances = useCallback(
    async (address: string, signal?: AbortSignal) => {
      const rawBalances = await fetchWithdrawBalances({
        userAddress: address,
        baseUrl,
        signal,
      });
      return rawBalances
        .map((item) => mapToBalance(item))
        .filter((item): item is WithdrawTokenBalance => item !== null);
    },
    [baseUrl, mapToBalance]
  );

  useEffect(() => {
    if (!shouldFetch) {
      setIsLoading(false);
      setError(null);
      setBalances(EMPTY_BALANCES);
      return;
    }

    let isActive = true;
    const controller = new AbortController();

    async function load() {
      setIsLoading(true);
      setError(null);

      try {
        const nextBalances = await loadBalances(
          trimmedAddress,
          controller.signal
        );
        if (!isActive) {
          return;
        }
        setBalances(nextBalances);
      } catch (err) {
        if (!isActive) {
          return;
        }
        if (isAbortError(err)) {
          return;
        }
        setBalances(EMPTY_BALANCES);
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
  }, [loadBalances, shouldFetch, trimmedAddress]);

  const refetch = useCallback(async () => {
    const address = latestAddressRef.current;
    if (!address) {
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      const nextBalances = await loadBalances(address);
      setBalances(nextBalances);
    } catch (err) {
      if (isAbortError(err)) {
        return;
      }
      setBalances(EMPTY_BALANCES);
      setError(toError(err));
    } finally {
      setIsLoading(false);
    }
  }, [loadBalances]);

  return {
    balances,
    isLoading,
    error,
    refetch,
  };
}

function toBigIntSafe(value: string): bigint | null {
  try {
    return BigInt(value);
  } catch {
    return null;
  }
}

function formatWithDecimals(value: bigint, decimals: number): string {
  try {
    return formatUnits(value, decimals);
  } catch {
    return "0";
  }
}
