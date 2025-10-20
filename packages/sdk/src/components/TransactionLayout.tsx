import { useCallback, useEffect, useMemo, useState } from "react";
import "@rainbow-me/rainbowkit/styles.css";
import { RainbowKitProvider, lightTheme } from "@rainbow-me/rainbowkit";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { Config } from "wagmi";
import { WagmiProvider } from "wagmi";

import { createDefaultWagmiConfig } from "../integrations/wagmi/config";
import { cn } from "../lib/utils";
import type { DepositAction, WithdrawAction } from "../types/transaction";
import type { TokenWithChains } from "../types/token";
import bgDot from "../img/bg-dot.svg";
import { DepositSection } from "./DepositSection";
import { WithdrawSection } from "./WithdrawSection";

export type TransactionTab = "deposit" | "withdraw";

export interface TransactionLayoutProps {
  defaultTab?: TransactionTab;
  tokenSymbol?: string;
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

export interface DepositProps extends TransactionComponentProps {}

export interface WithdrawProps extends TransactionComponentProps {}

export function TransactionLayout({
  defaultTab = "deposit",
  tokenSymbol = "ETH",
  tokens,
  wagmiConfig,
  walletConnectProjectId,
  rainbowKitAppName,
  onDeposit,
  onWithdraw,
  isDepositProcessing,
  isWithdrawProcessing,
  onTabChange,
  className,
}: TransactionLayoutProps) {
  const [queryClient] = useState(() => new QueryClient());

  const resolvedProjectId = useMemo(
    () => walletConnectProjectId ?? inferWalletConnectProjectId(),
    [walletConnectProjectId]
  );

  const config = useMemo<Config>(() => {
    if (wagmiConfig) {
      return wagmiConfig;
    }
    return createDefaultWagmiConfig({
      walletConnectProjectId: resolvedProjectId,
      appName: rainbowKitAppName,
    });
  }, [rainbowKitAppName, resolvedProjectId, wagmiConfig]);

  return (
    <WagmiProvider config={config}>
      <QueryClientProvider client={queryClient}>
        <RainbowKitProvider
          theme={lightTheme({
            overlayBlur: "small",
            accentColor: "hsl(var(--primary))",
            accentColorForeground: "hsl(var(--primary-foreground))",
            borderRadius: "large",
          })}
          modalSize="compact"
          appInfo={
            rainbowKitAppName ? { appName: rainbowKitAppName } : undefined
          }
        >
          <TransactionLayoutInner
            defaultTab={defaultTab}
            tokenSymbol={tokenSymbol}
            tokens={tokens}
            onDeposit={onDeposit}
            onWithdraw={onWithdraw}
            isDepositProcessing={Boolean(isDepositProcessing)}
            isWithdrawProcessing={Boolean(isWithdrawProcessing)}
            onTabChange={onTabChange}
            className={className}
          />
        </RainbowKitProvider>
      </QueryClientProvider>
    </WagmiProvider>
  );
}

interface TransactionLayoutInnerProps
  extends Pick<
    TransactionLayoutProps,
    | "defaultTab"
    | "tokenSymbol"
    | "tokens"
    | "onDeposit"
    | "onWithdraw"
    | "isDepositProcessing"
    | "isWithdrawProcessing"
    | "onTabChange"
    | "className"
  > {}

function TransactionLayoutInner({
  defaultTab = "deposit",
  tokenSymbol = "ETH",
  tokens,
  onDeposit,
  onWithdraw,
  isDepositProcessing = false,
  isWithdrawProcessing = false,
  onTabChange,
  className,
}: TransactionLayoutInnerProps) {
  const [activeTab, setActiveTab] = useState<TransactionTab>(defaultTab);

  const handleTabChange = useCallback(
    (tab: TransactionTab) => {
      setActiveTab(tab);
      onTabChange?.(tab);
    },
    [onTabChange]
  );

  useEffect(() => {
    setActiveTab((previous) =>
      previous === defaultTab ? previous : defaultTab
    );
  }, [defaultTab]);

  return (
    <div className="relative inline-block w-[450px]">
      <img
        src={bgDot}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 right-[-110px] -z-10 -translate-y-1/2"
      />
      <div
        className={cn(
          "relative z-10 w-full max-w-xl rounded-[24px] bg-[linear-gradient(90deg,#33FC00_58.97%,#DBEE04_100%)] p-[1px] shadow-[0_10px_40px_rgba(0,0,0,0.4)]",
          className
        )}
      >
        <div className="rounded-[24px] bg-[#121212] text-white">
          <div className="px-6 py-5">
            <div
              role="tablist"
              aria-orientation="horizontal"
              className="flex items-center gap-4"
            >
              <TabTrigger
                label="Deposit"
                value="deposit"
                isActive={activeTab === "deposit"}
                onSelect={handleTabChange}
              />
              <span aria-hidden="true" className="h-3 w-px bg-[#707070]" />
              <TabTrigger
                label="Withdraw"
                value="withdraw"
                isActive={activeTab === "withdraw"}
                onSelect={handleTabChange}
              />
            </div>

            <div className="mt-6">
              {activeTab === "deposit" ? (
                <DepositSection
                  tokenSymbol={tokenSymbol}
                  tokens={tokens}
                  isProcessing={isDepositProcessing}
                  onDeposit={onDeposit}
                />
              ) : (
                <WithdrawSection
                  tokenSymbol={tokenSymbol}
                  tokens={tokens}
                  isProcessing={isWithdrawProcessing}
                  onWithdraw={onWithdraw}
                />
              )}
            </div>

            <div className="mt-8 text-center text-[12px] font-extrabold">
              Powered by{" "}
              <span className="bg-[linear-gradient(90deg,#33FC00_58.97%,#DBEE04_100%)] bg-clip-text text-transparent">
                CycleUnit
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

interface TabTriggerProps {
  label: string;
  value: TransactionTab;
  isActive: boolean;
  onSelect: (tab: TransactionTab) => void;
}

function TabTrigger({ label, value, isActive, onSelect }: TabTriggerProps) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={isActive}
      className={cn(
        "select-none bg-transparent text-base leading-6 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
        isActive
          ? "font-extrabold text-transparent bg-[linear-gradient(90deg,#33FC00_58.97%,#DBEE04_100%)] bg-clip-text"
          : "font-medium text-[#707070]"
      )}
      onClick={() => onSelect(value)}
    >
      {label}
    </button>
  );
}

function inferWalletConnectProjectId(): string | undefined {
  if (typeof process !== "undefined") {
    return (
      process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID ??
      process.env.VITE_WALLETCONNECT_PROJECT_ID ??
      process.env.WALLETCONNECT_PROJECT_ID ??
      undefined
    );
  }
  return undefined;
}
