import type { TokenWithChains } from "../../types/token";

export interface UseAppAssetsOptions {
  enabled?: boolean;
}

export interface UseAppAssetsResult {
  tokens: TokenWithChains[];
  isLoading: boolean;
  error: Error | null;
}
