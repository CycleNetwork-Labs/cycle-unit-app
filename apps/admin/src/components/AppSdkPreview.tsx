import { useCallback, useState } from "react";
import type { DepositAction, TokenWithChains } from "cycle-unit";
import { Deposit } from "cycle-unit";

import baseIconUrl from "cycle-unit/img/chains/base.svg";
import ethereumIconUrl from "cycle-unit/img/chains/ethereum.svg";
import optimismIconUrl from "cycle-unit/img/chains/optimism.svg";
import ethIconUrl from "cycle-unit/img/tokens/eth.svg";
import usdcIconUrl from "cycle-unit/img/tokens/usdc.svg";

import { useWalletConnectProjectId } from "../hooks/useWalletConnectProjectId";
import { formatDepositAction } from "../lib/transactions";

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

export function AppSdkPreview() {
  const walletConnectProjectId = useWalletConnectProjectId();
  const [lastAction, setLastAction] = useState<string | null>(null);

  const handleDeposit = useCallback((action: DepositAction) => {
    setLastAction(formatDepositAction(action));
  }, []);

  return (
    <div className="flex flex-col items-center gap-6">
      <Deposit
        className="mx-auto w-full"
        rainbowKitAppName="Cycle Admin"
        walletConnectProjectId={walletConnectProjectId}
        tokens={DEMO_TOKENS}
        tokenSymbol="ETH"
        onDeposit={handleDeposit}
      />

      <div className="w-full max-w-[450px] self-center rounded-lg border border-[#121212]/10 bg-white/80 px-4 py-3 text-sm text-[#121212]/80 shadow-sm">
        <p className="font-medium text-[#121212]">Preview events</p>
        <p className="mt-1 text-xs text-[#121212]/70">
          {lastAction ?? "Interact with the Deposit flow to see emitted events."}
        </p>
      </div>
    </div>
  );
}
