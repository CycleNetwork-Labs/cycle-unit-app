import type { Config } from "wagmi";

import type { DepositAction, WithdrawAction } from "../transaction";
import type { TokenWithChains } from "../token";

export type TransactionTab = "deposit" | "withdraw";

export interface TransactionLayoutProps {
  defaultTab?: TransactionTab;
  availableTabs?: TransactionTab[];
  tokenSymbol?: string;
  /**
   * Identifier used to fetch available assets from the Cycle API.
   */
  appId?: string;
  tokens?: TokenWithChains[];
  wagmiConfig?: Config;
  walletConnectProjectId?: string;
  rainbowKitAppName?: string;
  onDeposit?: (action: DepositAction) => void;
  onWithdraw?: (action: WithdrawAction) => void;
  isDepositProcessing?: boolean;
  isWithdrawProcessing?: boolean;
  onTabChange?: (tab: TransactionTab) => void;
  className?: string;
}

export type TransactionComponentProps = Omit<
  TransactionLayoutProps,
  "defaultTab"
>;

export type DepositProps = TransactionComponentProps;

export type WithdrawProps = TransactionComponentProps;
