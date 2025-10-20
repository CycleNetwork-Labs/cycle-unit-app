import { useCallback } from "react";
import type { DepositAction, WithdrawAction, TokenWithChains } from "cycle-unit";
import { TransactionLayout } from "cycle-unit";

import baseIconUrl from "cycle-unit/img/chains/base.svg";
import ethereumIconUrl from "cycle-unit/img/chains/ethereum.svg";
import optimismIconUrl from "cycle-unit/img/chains/optimism.svg";
import ethIconUrl from "cycle-unit/img/tokens/eth.svg";
import usdcIconUrl from "cycle-unit/img/tokens/usdc.svg";

import {
  formatDepositAction,
  formatWithdrawAction,
} from "../utils/transaction";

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

interface TransactionShowcaseProps {
  walletConnectProjectId?: string;
  onActionMessage: (message: string) => void;
}

export function TransactionShowcase({
  walletConnectProjectId,
  onActionMessage,
}: TransactionShowcaseProps) {
  const handleDeposit = useCallback(
    (action: DepositAction) => {
      onActionMessage(formatDepositAction(action));
    },
    [onActionMessage]
  );

  const handleWithdraw = useCallback(
    (action: WithdrawAction) => {
      onActionMessage(formatWithdrawAction(action));
    },
    [onActionMessage]
  );

  return (
    <TransactionLayout
      className="mx-auto w-full"
      rainbowKitAppName="Cycle UI Playground"
      walletConnectProjectId={walletConnectProjectId}
      tokens={DEMO_TOKENS}
      tokenSymbol="ETH"
      onDeposit={handleDeposit}
      onWithdraw={handleWithdraw}
    />
  );
}
