import type { TokenWithChains } from "../../types/token";

export interface UseVaultAssetsOptions {
  enabled?: boolean;
}

export interface UseVaultAssetsResult {
  tokens: TokenWithChains[];
  isLoading: boolean;
  error: Error | null;
}
