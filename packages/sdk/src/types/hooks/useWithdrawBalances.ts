export interface WithdrawTokenBalance {
  tokenSymbol: string;
  tokenDecimals: number;
  tokenAmountRaw: bigint;
  tokenAmountFormatted: string;
  feeSymbol: string;
  feeDecimals: number;
  feeAmountRaw: bigint;
  feeAmountFormatted: string;
}

export interface UseWithdrawBalancesOptions {
  enabled?: boolean;
  baseUrl: string;
}

export interface UseWithdrawBalancesResult {
  balances: WithdrawTokenBalance[];
  isLoading: boolean;
  error: Error | null;
  refetch: () => Promise<void>;
}
