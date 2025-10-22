import { getDefaultConfig } from "@rainbow-me/rainbowkit";
import { createConfig, http } from "wagmi";
import { injected } from "wagmi/connectors";
import { mainnet, sepolia } from "wagmi/chains";
import type { Chain } from "viem";

export interface DefaultWagmiConfigOptions {
  /**
   * WalletConnect Cloud project ID.
   * If omitted, only injected wallets will be available.
   */
  walletConnectProjectId?: string;
  /**
   * Application name presented in wallet modals.
   */
  appName?: string;
  /**
   * Override the default chain list.
   */
  chains?: readonly [Chain, ...Chain[]];
}

export const FALLBACK_WAGMI_CHAINS = [mainnet, sepolia] as const satisfies readonly [
  Chain,
  ...Chain[],
];

export function createDefaultWagmiConfig(
  options: DefaultWagmiConfigOptions = {}
) {
  const {
    walletConnectProjectId,
    appName = "Cycle UI",
    chains = FALLBACK_WAGMI_CHAINS,
  } = options;

  const transports = chains.reduce<Record<number, ReturnType<typeof http>>>(
    (map, chain) => {
      map[chain.id] = http();
      return map;
    },
    {}
  );

  if (walletConnectProjectId) {
    return getDefaultConfig({
      appName,
      projectId: walletConnectProjectId,
      chains,
      transports,
      ssr: false,
    });
  }

  return createConfig({
    chains,
    connectors: [injected()],
    transports,
    ssr: false,
  });
}

export const defaultWagmiConfig = createDefaultWagmiConfig();
