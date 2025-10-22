import { useMemo } from "react";

export function useWalletConnectProjectId(): string | undefined {
  return useMemo(() => {
    const env = import.meta.env as Record<string, string | undefined>;
    return (
      env.VITE_WALLETCONNECT_PROJECT_ID ??
      env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID ??
      env.WALLETCONNECT_PROJECT_ID
    );
  }, []);
}
