import { useMemo, useState, type ReactNode } from "react";
import { RainbowKitProvider, lightTheme } from "@rainbow-me/rainbowkit";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { Config } from "wagmi";
import { WagmiProvider } from "wagmi";
import { createDefaultWagmiConfig } from "cycle-unit";

import { AdminAuthProvider } from "../context/AdminAuthContext";
import { ToastProvider } from "../context/ToastContext";

export function AppProviders({ children }: { children: ReactNode }) {
  const [queryClient] = useState(() => new QueryClient());
  const walletConnectProjectId = useMemo(
    () => resolveWalletConnectProjectId(),
    []
  );

  const wagmiConfig = useMemo<Config>(
    () =>
      createDefaultWagmiConfig({
        walletConnectProjectId,
        appName: "Cycle Admin",
      }),
    [walletConnectProjectId]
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
            <AdminAuthProvider>{children}</AdminAuthProvider>
          </ToastProvider>
        </RainbowKitProvider>
      </QueryClientProvider>
    </WagmiProvider>
  );
}

function resolveWalletConnectProjectId(): string | undefined {
  if (typeof import.meta === "undefined" || !import.meta.env) {
    return undefined;
  }
  const env = import.meta.env as Record<string, string | undefined>;
  return (
    env.VITE_WALLETCONNECT_PROJECT_ID ??
    env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID ??
    env.WALLETCONNECT_PROJECT_ID
  );
}
