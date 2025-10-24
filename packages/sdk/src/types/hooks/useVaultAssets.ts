import type { TokenWithChains } from "../../types/token";

export interface UseVaultAssetsOptions {
  enabled?: boolean;
  baseUrl: string;
}

export interface UseVaultAssetsResult {
  tokens: TokenWithChains[];
  isLoading: boolean;
  error: Error | null;
}
