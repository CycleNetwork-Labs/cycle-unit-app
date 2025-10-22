import type { TokenWithChains } from "cycle-unit";
import { Deposit } from "cycle-unit";

import baseIconUrl from "cycle-unit/img/chains/base.svg";
import ethereumIconUrl from "cycle-unit/img/chains/ethereum.svg";
import optimismIconUrl from "cycle-unit/img/chains/optimism.svg";
import ethIconUrl from "cycle-unit/img/tokens/eth.svg";
import usdcIconUrl from "cycle-unit/img/tokens/usdc.svg";

import { useWalletConnectProjectId } from "../hooks/useWalletConnectProjectId";

const DEMO_CHAINS: TokenWithChains["chains"] = [
  {
    id: "ethereum",
    name: "Ethereum",
    slug: "eth-mainnet",
    icon: ethereumIconUrl,
  },
  {
    id: "base",
    name: "Base",
    slug: "base",
    icon: baseIconUrl,
  },
  {
    id: "optimism",
    name: "Optimism",
    slug: "optimism",
    icon: optimismIconUrl,
  },
];

const DEMO_TOKENS: TokenWithChains[] = [
  {
    value: "eth",
    label: "ETH",
    icon: ethIconUrl,
    usdPrice: 3200,
    balance: "2.5",
    chains: DEMO_CHAINS,
  },
  {
    value: "usdc",
    label: "USDC",
    icon: usdcIconUrl,
    usdPrice: 1,
    balance: "1500",
    chains: DEMO_CHAINS,
  },
];

interface AppSdkPreviewProps {
  appId?: string;
  refreshKey?: string;
}

export function AppSdkPreview({ appId, refreshKey }: AppSdkPreviewProps) {
  const walletConnectProjectId = useWalletConnectProjectId();
  const normalizedAppId = appId?.trim() ?? "";
  const shouldUseDemoTokens = normalizedAppId.length === 0;
  const previewKey = `${normalizedAppId || "demo"}-${refreshKey ?? "0"}`;

  return (
    <div key={previewKey} className="flex flex-col items-center">
      <Deposit
        className="mx-auto w-full"
        rainbowKitAppName="Cycle Admin"
        walletConnectProjectId={walletConnectProjectId}
        appId={shouldUseDemoTokens ? undefined : normalizedAppId}
        vaultChainId={11155111}
        vaultContract="0xB31D0B318e88cE2E1664c9522Ed9b09705200D7F"
        tokens={shouldUseDemoTokens ? DEMO_TOKENS : undefined}
        tokenSymbol="ETH"
      />
    </div>
  );
}
