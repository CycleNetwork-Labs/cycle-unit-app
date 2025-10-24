import { useEffect, useMemo, useState, type ReactNode } from "react";
import { RainbowKitProvider, lightTheme } from "@rainbow-me/rainbowkit";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { Config } from "wagmi";
import { WagmiProvider } from "wagmi";
import type { Chain } from "viem";
import {
  FALLBACK_WAGMI_CHAINS,
  createDefaultWagmiConfig,
  resolveAvailableWagmiChains,
} from "cycle-unit";

import { AdminAuthProvider } from "../context/AdminAuthContext";
import { ToastProvider } from "../context/ToastContext";
import { resolveAdminApiBaseUrl } from "../lib/env";

export function AppProviders({ children }: { children: ReactNode }) {
  const [queryClient] = useState(() => new QueryClient());
  const walletConnectProjectId = useMemo(
    () => resolveWalletConnectProjectId(),
    []
  );
  const [apiBaseUrl] = useState(() => resolveAdminApiBaseUrl());

  const [resolvedChains, setResolvedChains] = useState<
    readonly [Chain, ...Chain[]]
  >(FALLBACK_WAGMI_CHAINS);
  const [hasResolvedChains, setHasResolvedChains] = useState(false);

  useEffect(() => {
    if (hasResolvedChains) {
      return;
    }

    let isMounted = true;
    const controller = new AbortController();

    resolveAvailableWagmiChains({
      signal: controller.signal,
      baseUrl: apiBaseUrl,
    })
      .then((chains) => {
        if (!isMounted) {
          return;
        }
        setResolvedChains(chains);
        setHasResolvedChains(true);
      })
      .catch((error) => {
        if (isAbortError(error) || !isMounted) {
          return;
        }
        setResolvedChains(FALLBACK_WAGMI_CHAINS);
        setHasResolvedChains(true);
      });

    return () => {
      isMounted = false;
      controller.abort();
    };
  }, [apiBaseUrl, hasResolvedChains]);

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

function isAbortError(error: unknown): error is DOMException {
  return error instanceof DOMException && error.name === "AbortError";
}
