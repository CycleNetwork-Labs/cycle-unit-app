import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactElement,
} from "react";
import "@rainbow-me/rainbowkit/styles.css";
import { RainbowKitProvider, useConnectModal } from "@rainbow-me/rainbowkit";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { Config } from "wagmi";
import { WagmiProvider } from "wagmi";
import type { Chain } from "viem";

import {
  FALLBACK_WAGMI_CHAINS,
  createDefaultWagmiConfig,
} from "../integrations/wagmi/config";
import { DEFAULT_PRIMARY_CHAIN_ID } from "../constants/contracts";
import { resolveAvailableWagmiChains } from "../lib/chains";
import { cn } from "../lib/utils";
import type {
  TransactionLayoutProps,
  TransactionTab,
} from "../types/components/transaction-layout";
import bgDot from "../img/bg-dot.svg";
import { DepositSection } from "./DepositSection";
import { WithdrawSection } from "./WithdrawSection";

export function TransactionLayout(
  props: TransactionLayoutProps
): ReactElement | null {
  const {
    shouldProvideProviders: providerOverride,
    ...restProps
  } = props;
  const { openConnectModal } = useConnectModal();
  const hasRainbowKitProvider = typeof openConnectModal === "function";
  const shouldProvideProviders =
    typeof providerOverride === "boolean"
      ? providerOverride
      : !hasRainbowKitProvider;

  return (
    <TransactionLayoutProviderSwitch
      {...restProps}
      shouldProvideProviders={shouldProvideProviders}
    />
  );
}

interface TransactionLayoutInnerProps
  extends Pick<
    TransactionLayoutProps,
    | "defaultTab"
    | "availableTabs"
    | "appId"
    | "vaultChainId"
    | "vaultContract"
    | "contractConfig"
    | "tokenSymbol"
    | "tokens"
    | "onDeposit"
    | "onWithdraw"
    | "isDepositProcessing"
    | "isWithdrawProcessing"
    | "onTabChange"
    | "className"
    | "apiBaseUrl"
  > {
  apiBaseUrl: string;
}

type TransactionLayoutWithProvidersProps = TransactionLayoutInnerProps &
  Pick<
    TransactionLayoutProps,
    "wagmiConfig" | "walletConnectProjectId"
  >;

interface TransactionLayoutProviderSwitchProps
  extends TransactionLayoutWithProvidersProps {
  shouldProvideProviders: boolean;
}

function TransactionLayoutProviderSwitch({
  shouldProvideProviders,
  wagmiConfig,
  walletConnectProjectId,
  apiBaseUrl,
  defaultTab = "deposit",
  availableTabs,
  appId,
  vaultChainId,
  vaultContract,
  contractConfig,
  tokenSymbol = "ETH",
  tokens,
  onDeposit,
  onWithdraw,
  isDepositProcessing,
  isWithdrawProcessing,
  onTabChange,
  className,
}: TransactionLayoutProviderSwitchProps) {
  const [queryClient] = useState(() => new QueryClient());

  const resolvedVaultChainId =
    vaultChainId ?? DEFAULT_PRIMARY_CHAIN_ID;

  const resolvedVaultContract = useMemo(() => {
    if (vaultContract) {
      return vaultContract;
    }
    if (!contractConfig) {
      return undefined;
    }
    return contractConfig[resolvedVaultChainId]?.vault;
  }, [contractConfig, resolvedVaultChainId, vaultContract]);

  const resolvedProjectId = useMemo(
    () => walletConnectProjectId ?? inferWalletConnectProjectId(),
    [walletConnectProjectId]
  );

  const [resolvedChains, setResolvedChains] = useState<
    readonly [Chain, ...Chain[]]
  >(FALLBACK_WAGMI_CHAINS);
  const [hasResolvedChains, setHasResolvedChains] = useState(false);
  const previousBaseUrlRef = useRef<string | null>(null);

  useEffect(() => {
    if (!shouldProvideProviders) {
      return;
    }
    if (wagmiConfig) {
      return;
    }
    if (previousBaseUrlRef.current === apiBaseUrl) {
      return;
    }
    previousBaseUrlRef.current = apiBaseUrl;
    setHasResolvedChains(false);
  }, [apiBaseUrl, shouldProvideProviders, wagmiConfig]);

  useEffect(() => {
    if (!shouldProvideProviders) {
      return;
    }
    if (wagmiConfig || hasResolvedChains) {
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
        if (!isMounted || isAbortError(error)) {
          return;
        }
        setResolvedChains(FALLBACK_WAGMI_CHAINS);
        setHasResolvedChains(true);
      });

    return () => {
      isMounted = false;
      controller.abort();
    };
  }, [apiBaseUrl, hasResolvedChains, shouldProvideProviders, wagmiConfig]);

  const resolvedConfig = useMemo<Config | null>(() => {
    if (wagmiConfig) {
      return wagmiConfig;
    }
    if (!shouldProvideProviders) {
      return null;
    }
    return createDefaultWagmiConfig({
      walletConnectProjectId: resolvedProjectId,
      chains: resolvedChains,
    });
  }, [
    resolvedChains,
    resolvedProjectId,
    shouldProvideProviders,
    wagmiConfig,
  ]);

  const inner = (
    <TransactionLayoutInner
      defaultTab={defaultTab}
      availableTabs={availableTabs}
      appId={appId}
      vaultChainId={resolvedVaultChainId}
      vaultContract={resolvedVaultContract}
      contractConfig={contractConfig}
      tokenSymbol={tokenSymbol}
      tokens={tokens}
      onDeposit={onDeposit}
      onWithdraw={onWithdraw}
      isDepositProcessing={isDepositProcessing}
      isWithdrawProcessing={isWithdrawProcessing}
      onTabChange={onTabChange}
      className={className}
      apiBaseUrl={apiBaseUrl}
    />
  );

  if (!shouldProvideProviders) {
    return (
      <QueryClientProvider client={queryClient}>{inner}</QueryClientProvider>
    );
  }

  const activeConfig = resolvedConfig;
  if (!activeConfig) {
    throw new Error("Wagmi config is required when providing providers.");
  }

  return (
    <WagmiProvider config={activeConfig}>
      <QueryClientProvider client={queryClient}>
        <RainbowKitProvider>{inner}</RainbowKitProvider>
      </QueryClientProvider>
    </WagmiProvider>
  );
}

function TransactionLayoutInner({
  defaultTab = "deposit",
  availableTabs,
  appId,
  vaultChainId,
  vaultContract,
  contractConfig,
  tokenSymbol = "ETH",
  tokens,
  onDeposit,
  onWithdraw,
  isDepositProcessing = false,
  isWithdrawProcessing = false,
  onTabChange,
  className,
  apiBaseUrl,
}: TransactionLayoutInnerProps) {
  const tabs = useMemo<TransactionTab[]>(() => {
    if (!availableTabs || availableTabs.length === 0) {
      return ["deposit", "withdraw"];
    }

    const uniqueTabs = availableTabs.filter((tab, index, array) => {
      const isSupported = tab === "deposit" || tab === "withdraw";
      const isFirstOccurrence = array.indexOf(tab) === index;
      return isSupported && isFirstOccurrence;
    });

    return uniqueTabs.length > 0 ? uniqueTabs : ["deposit", "withdraw"];
  }, [availableTabs]);

  const [activeTab, setActiveTab] = useState<TransactionTab>(() => {
    if (tabs.includes(defaultTab)) {
      return defaultTab;
    }
    return tabs[0];
  });

  const handleTabChange = useCallback(
    (tab: TransactionTab) => {
      if (!tabs.includes(tab)) {
        return;
      }
      setActiveTab(tab);
      onTabChange?.(tab);
    },
    [onTabChange, tabs]
  );

  useEffect(() => {
    const nextDefault = tabs.includes(defaultTab) ? defaultTab : tabs[0];
    setActiveTab((previous) => {
      if (!tabs.includes(previous)) {
        return nextDefault;
      }
      if (previous === nextDefault) {
        return previous;
      }
      return nextDefault;
    });
  }, [defaultTab, tabs]);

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
              {tabs.flatMap((tab, index) => {
                const elements = [
                  <TabTrigger
                    key={`tab-${tab}`}
                    label={tab === "deposit" ? "Deposit" : "Withdraw"}
                    value={tab}
                    isActive={activeTab === tab}
                    onSelect={handleTabChange}
                  />,
                ];

                if (index < tabs.length - 1) {
                  elements.push(
                    <span
                      key={`separator-${tab}`}
                      aria-hidden="true"
                      className="h-3 w-px bg-[#707070]"
                    />
                  );
                }

                return elements;
              })}
            </div>

            <div className="mt-6">
              {activeTab === "deposit" && tabs.includes("deposit") ? (
                <DepositSection
                  tokenSymbol={tokenSymbol}
                  appId={appId}
                  vaultChainId={vaultChainId}
                  vaultContract={vaultContract}
                  contractConfig={contractConfig}
                  tokens={tokens}
                  isProcessing={isDepositProcessing}
                  onDeposit={onDeposit}
                  apiBaseUrl={apiBaseUrl}
                />
              ) : null}
              {activeTab === "withdraw" && tabs.includes("withdraw") ? (
                <WithdrawSection
                  tokenSymbol={tokenSymbol}
                  appId={appId}
                  tokens={tokens}
                  isProcessing={isWithdrawProcessing}
                  onWithdraw={onWithdraw}
                  vaultChainId={vaultChainId}
                  apiBaseUrl={apiBaseUrl}
                />
              ) : null}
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

function isAbortError(error: unknown): error is DOMException {
  return error instanceof DOMException && error.name === "AbortError";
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
