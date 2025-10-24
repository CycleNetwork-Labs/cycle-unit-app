import { useMemo, useState, type ReactNode } from "react";
import { RainbowKitProvider, lightTheme } from "@rainbow-me/rainbowkit";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { Config } from "wagmi";
import { WagmiProvider } from "wagmi";
import { createDefaultWagmiConfig } from "cycle-unit";

import { AdminAuthProvider } from "../context/AdminAuthContext";
import { ToastProvider } from "../context/ToastContext";
import { useAdminAvailableChains } from "../hooks/useAdminAvailableChains";
import { useWalletConnectProjectId } from "../hooks/useWalletConnectProjectId";
import { resolveAdminApiBaseUrl } from "../lib/env";

export function AppProviders({ children }: { children: ReactNode }) {
  const [queryClient] = useState(() => new QueryClient());
  const walletConnectProjectId = useWalletConnectProjectId();
  const apiBaseUrl = useMemo(() => resolveAdminApiBaseUrl(), []);
  const { chains: resolvedChains } = useAdminAvailableChains(apiBaseUrl);

  const wagmiConfig = useMemo<Config>(
    () =>
      createDefaultWagmiConfig({
        walletConnectProjectId,
        appName: "Cycle Admin",
        chains: resolvedChains,
      }),
    [resolvedChains, walletConnectProjectId]
  );

  return (
    <WagmiProvider config={wagmiConfig}>
      <QueryClientProvider client={queryClient}>
        <RainbowKitProvider
          modalSize="compact"
          theme={lightTheme({
            accentColor: "hsl(var(--primary))",
            accentColorForeground: "hsl(var(--primary-foreground))",
            borderRadius: "large",
            overlayBlur: "small",
          })}
          appInfo={{ appName: "Cycle Admin" }}
        >
          <ToastProvider>
            <AdminAuthProvider apiBaseUrl={apiBaseUrl}>
              {children}
            </AdminAuthProvider>
          </ToastProvider>
        </RainbowKitProvider>
      </QueryClientProvider>
    </WagmiProvider>
  );
}
