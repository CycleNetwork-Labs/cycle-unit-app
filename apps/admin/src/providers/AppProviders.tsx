import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { RainbowKitProvider, lightTheme } from "@rainbow-me/rainbowkit";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { Chain } from "viem";
import { WagmiProvider } from "wagmi";
import {
  createDefaultWagmiConfig,
  FALLBACK_WAGMI_CHAINS,
  resolveAvailableWagmiChains,
} from "cycle-unit";

import { AdminAuthProvider } from "../context/AdminAuthContext";
import { ToastProvider } from "../context/ToastContext";
import { useWalletConnectProjectId } from "../hooks/useWalletConnectProjectId";
import { ADMIN_API_BASE_URL } from "../constants/env";
import { CenteredLoader } from "../components/CenteredLoader";

/**
 * Initialize component, fetch chains before creating Providers
 */
function AppProvidersInitializer({ children }: { children: ReactNode }) {
  const walletConnectProjectId = useWalletConnectProjectId();
  const apiBaseUrl = ADMIN_API_BASE_URL;

  const [initData, setInitData] = useState<{
    chains: readonly [Chain, ...Chain[]];
    walletConnectProjectId: string | undefined;
    apiBaseUrl: string;
  } | null>(null);

  // Track initialization status with ref to avoid duplicate requests from Strict Mode double mounting
  const initStartedRef = useRef(false);

  // Fetch chains once on component mount
  useEffect(() => {
    // Skip if initialization has already started
    if (initStartedRef.current) {
      return;
    }

    initStartedRef.current = true;

    console.log(
      "[AppProviders] Starting chain initialization, baseUrl:",
      apiBaseUrl
    );

    // Don't use AbortController, let request complete naturally (due to caching mechanism)
    resolveAvailableWagmiChains({
      baseUrl: apiBaseUrl,
    })
      .then((resolvedChains) => {
        console.log(
          "[AppProviders] Chains initialized successfully:",
          resolvedChains.map((c) => ({ id: c.id, name: c.name }))
        );
        // Set all initialization data at once to ensure stability
        setInitData({
          chains: resolvedChains,
          walletConnectProjectId,
          apiBaseUrl,
        });
      })
      .catch((error) => {
        console.error(
          "[AppProviders] Failed to fetch chain list, using fallback:",
          error
        );
        setInitData({
          chains: FALLBACK_WAGMI_CHAINS,
          walletConnectProjectId,
          apiBaseUrl,
        });
      });
  }, [apiBaseUrl, walletConnectProjectId]);

  // Wait for initialization to complete
  if (!initData) {
    return <CenteredLoader />;
  }

  return (
    <AppProvidersWithChains initData={initData}>
      {children}
    </AppProvidersWithChains>
  );
}

/**
 * Internal Providers component using fetched chains
 * This component will only be rendered once, all configurations are stabilized
 */
function AppProvidersWithChains({
  children,
  initData,
}: {
  children: ReactNode;
  initData: {
    chains: readonly [Chain, ...Chain[]];
    walletConnectProjectId: string | undefined;
    apiBaseUrl: string;
  };
}) {
  // Use useState to ensure these objects are created only once and never change
  const [queryClient] = useState(() => new QueryClient());
  const [wagmiConfig] = useState(() =>
    createDefaultWagmiConfig({
      walletConnectProjectId: initData.walletConnectProjectId,
      appName: "Cycle Admin",
      chains: initData.chains,
    })
  );

  // Use useMemo to stabilize RainbowKit configuration object, avoiding creating new objects on each render
  const rainbowKitTheme = useMemo(
    () =>
      lightTheme({
        accentColor: "hsl(var(--primary))",
        accentColorForeground: "hsl(var(--primary-foreground))",
        borderRadius: "large",
        overlayBlur: "small",
      }),
    []
  );

  return (
    <WagmiProvider config={wagmiConfig}>
      <QueryClientProvider client={queryClient}>
        <RainbowKitProvider>
          <ToastProvider>
            <AdminAuthProvider apiBaseUrl={initData.apiBaseUrl}>
              {children}
            </AdminAuthProvider>
          </ToastProvider>
        </RainbowKitProvider>
      </QueryClientProvider>
    </WagmiProvider>
  );
}

export function AppProviders({ children }: { children: ReactNode }) {
  return <AppProvidersInitializer>{children}</AppProvidersInitializer>;
}
