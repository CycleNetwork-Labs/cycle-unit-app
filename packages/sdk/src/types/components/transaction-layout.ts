import type { Config } from "wagmi";

import type { ChainContractsConfig } from "../../constants/contracts";
import type { DepositAction, WithdrawAction } from "../transaction";
import type { TokenWithChains } from "../token";

export type TransactionTab = "deposit" | "withdraw";

export interface TransactionLayoutProps {
  defaultTab?: TransactionTab;
  availableTabs?: TransactionTab[];
  tokenSymbol?: string;
  /**
   * When true (default), the layout mounts its own Wagmi/RainbowKit/QueryClient providers.
   * Set to false if the host application already supplies compatible providers.
   */
  withProviders?: boolean;
  /**
   * Base URL for Cycle API requests. Required for all API communication.
   */
  apiBaseUrl: string;
  /**
   * Identifier used to fetch available assets from the Cycle API.
   */
  appId?: string;
  /**
   * Chain id whose Vault contract receives deposits.
   */
  vaultChainId?: number;
  /**
   * Contract address used for same-chain vault deposits and bridge destination.
   */
  vaultContract?: string;
  /**
   * Optional map of chain-specific contract overrides (e.g. CycleAsset per source chain).
   */
  contractConfig?: Record<number, ChainContractsConfig>;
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
