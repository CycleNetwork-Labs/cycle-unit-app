import type { TokenWithChains } from "../../types/token";

export interface UseAppAssetsOptions {
  enabled?: boolean;
  baseUrl: string;
}

export interface UseAppAssetsResult {
  tokens: TokenWithChains[];
  isLoading: boolean;
  error: Error | null;
}
