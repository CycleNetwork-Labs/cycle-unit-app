import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import { useConnectModal } from "@rainbow-me/rainbowkit";
import { useAccount } from "wagmi";

import infoIcon from "../img/info.svg";
import { useAppAssets } from "../hooks/useAppAssets";
import { useDepositExecutor } from "../hooks/useDepositExecutor";
import { useTokenBalance } from "../hooks/useTokenBalance";
import { isPositiveNumber, isValidDecimalInput } from "../lib/utils";
import type { ChainContractsConfig } from "../constants/contracts";
import type { DepositAction } from "../types/transaction";
import type { SupportedChain, TokenWithChains } from "../types/token";
import { Button } from "../ui/button";
import { ChainSelect } from "./ChainSelect";
import { TokenSelect } from "./TokenSelect";

const SUCCESS_TOAST_DURATION_MS = 3200;

interface DepositSectionProps {
  tokenSymbol: string;
  appId?: string;
  vaultChainId?: number;
  vaultContract?: string;
  contractConfig?: Record<number, ChainContractsConfig>;
  tokens?: TokenWithChains[];
  isProcessing: boolean;
  onDeposit?: (action: DepositAction) => void;
  apiBaseUrl: string;
}

export function DepositSection({
  tokenSymbol,
  appId,
  vaultChainId,
  vaultContract,
  contractConfig,
  tokens,
  isProcessing,
  onDeposit,
  apiBaseUrl,
}: DepositSectionProps) {
  const { isConnected } = useAccount();
  const { openConnectModal } = useConnectModal();

  const providedTokens = tokens && tokens.length > 0 ? tokens : undefined;

  const normalizedAppId = appId?.trim() ?? "";
  const shouldFetchAppAssets = !providedTokens && normalizedAppId.length > 0;

  const {
    tokens: fetchedTokens,
    isLoading: isLoadingAppTokens,
    error: appTokensError,
  } = useAppAssets(normalizedAppId, {
    enabled: shouldFetchAppAssets,
    baseUrl: apiBaseUrl,
  });

  const isLoadingTokens = shouldFetchAppAssets ? isLoadingAppTokens : false;
  const tokensError = shouldFetchAppAssets ? appTokensError : null;

  const availableTokens = useMemo(
    () => (providedTokens ? providedTokens : fetchedTokens),
    [providedTokens, fetchedTokens]
  );

  const tokenOptions = useMemo(
    () =>
      availableTokens.map(({ value, label, icon }) => ({
        value,
        label,
        icon,
      })),
    [availableTokens]
  );

  const [selectedTokenValue, setSelectedTokenValue] = useState<string>(
    () => tokenOptions[0]?.value ?? ""
  );
  const [amount, setAmount] = useState("");
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!toastMessage) {
      return;
    }
    const timer = setTimeout(
      () => setToastMessage(null),
      SUCCESS_TOAST_DURATION_MS
    );
    return () => clearTimeout(timer);
  }, [toastMessage]);

  useEffect(() => {
    if (!tokenOptions.length) {
      if (selectedTokenValue !== "") {
        setSelectedTokenValue("");
      }
      return;
    }

    const existingOption = tokenOptions.some(
      (token) => token.value === selectedTokenValue
    );
    if (existingOption) {
      return;
    }

    const fallbackValue = tokenOptions[0]?.value ?? "";
    if (selectedTokenValue !== fallbackValue) {
      setSelectedTokenValue(fallbackValue);
    }
  }, [selectedTokenValue, tokenOptions]);

  const activeToken = useMemo(
    () =>
      availableTokens.find((token) => token.value === selectedTokenValue) ??
      availableTokens[0],
    [availableTokens, selectedTokenValue]
  );

  const activeChains = useMemo(() => activeToken?.chains ?? [], [activeToken]);

  const [selectedChainId, setSelectedChainId] = useState<string>(
    () => activeChains[0]?.id ?? ""
  );

  useEffect(() => {
    const availableChainIds = activeChains.map((chain) => chain.id);
    if (!availableChainIds.length) {
      if (selectedChainId !== "") {
        setSelectedChainId("");
      }
      return;
    }

    if (selectedChainId && availableChainIds.includes(selectedChainId)) {
      return;
    }

    const fallbackChainId = availableChainIds[0] ?? "";
    if (selectedChainId !== fallbackChainId) {
      setSelectedChainId(fallbackChainId);
    }
  }, [selectedChainId, activeChains]);

  const activeChain = useMemo<SupportedChain | undefined>(() => {
    if (selectedChainId) {
      return activeChains.find((chain) => chain.id === selectedChainId);
    }
    return activeChains[0];
  }, [activeChains, selectedChainId]);

  const displayTokenLabel = activeToken?.label ?? tokenSymbol;
  const balanceUnitLabel = activeToken?.tokenSymbol ?? displayTokenLabel;

  const {
    formatted: walletBalanceFormatted,
    normalized: walletBalance,
    isLoading: isBalanceLoading,
    refetch: balanceRefetch,
  } = useTokenBalance({
    token: activeToken,
    chain: activeChain,
  });

  const balanceRefetchRef = useRef(balanceRefetch);
  useEffect(() => {
    balanceRefetchRef.current = balanceRefetch;
  }, [balanceRefetch]);

  useEffect(() => {
    setAmount("");
    if (activeChain?.id) {
      void balanceRefetchRef.current?.();
    }
  }, [activeChain?.id, activeToken?.value]);

  const {
    execute: executeDeposit,
    isExecuting,
    error: executionError,
  } = useDepositExecutor({
    vaultChainId,
    vaultAddress: vaultContract,
    contractMap: contractConfig,
    onComplete: onDeposit,
    apiBaseUrl,
  });

  const buttonLabel = !isConnected
    ? "Connect Wallet"
    : isProcessing || isExecuting
    ? "Processing…"
    : isLoadingTokens
    ? "Loading…"
    : "Deposit";

  const amountIsValid = useMemo(() => isPositiveNumber(amount), [amount]);

  const handleAmountChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => {
      const nextValue = event.currentTarget.value;
      if (isValidDecimalInput(nextValue)) {
        setAmount(nextValue);
      }
    },
    []
  );

  const buttonDisabled =
    isConnected &&
    (isProcessing ||
      isExecuting ||
      isLoadingTokens ||
      isBalanceLoading ||
      !amountIsValid ||
      !activeToken ||
      !activeChain);

  const handleSubmit = useCallback(
    async (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      if (!isConnected) {
        openConnectModal?.();
        return;
      }
      if (
        isProcessing ||
        isExecuting ||
        !amountIsValid ||
        !activeToken ||
        !activeChain
      ) {
        return;
      }
      try {
        await executeDeposit({
          amount,
          token: activeToken,
          chain: activeChain,
        });
        setToastMessage("Deposit submitted successfully.");
        setAmount("");
        void balanceRefetchRef.current?.();
      } catch (error) {
        console.error(error);
      }
    },
    [
      activeChain,
      activeToken,
      amount,
      amountIsValid,
      isConnected,
      isExecuting,
      isProcessing,
      executeDeposit,
      openConnectModal,
    ]
  );

  const wasExecutingRef = useRef(false);
  useEffect(() => {
    if (wasExecutingRef.current && !isExecuting) {
      setAmount("");
      void balanceRefetchRef.current?.();
    }
    wasExecutingRef.current = isExecuting;
  }, [isExecuting]);

  const amountId = useId();
  const balanceAmount = walletBalance ?? activeToken?.balance ?? "0";
  const balanceDisplay = walletBalanceFormatted ?? balanceAmount ?? "0";

  const handleMaxClick = useCallback(() => {
    if (balanceAmount && Number(balanceAmount) > 0) {
      setAmount(balanceAmount);
    }
  }, [balanceAmount]);

  return (
    <div className="relative">
      <form className="flex flex-col" onSubmit={handleSubmit}>
        <TokenSelect
          tokens={tokenOptions}
          value={selectedTokenValue}
          onValueChange={setSelectedTokenValue}
          disabled={isProcessing || tokenOptions.length === 0}
          isLoading={isLoadingTokens && !providedTokens}
        />
        {!isLoadingTokens && tokenOptions.length === 0 ? (
          <p className="mt-2 text-xs font-semibold text-[#8C8C8C]">
            No tokens available for this app. Update supported tokens to enable
            deposits.
          </p>
        ) : null}

        <div className="rounded-[12px] border border-[#707070] bg-[#1c1c1c] px-3 py-3 mb-4 mt-[16px]">
          <div className="flex items-start justify-between gap-4">
            <div className="flex flex-1 flex-col">
              <input
                id={amountId}
                inputMode="decimal"
                placeholder="0.00"
                value={amount}
                onChange={handleAmountChange}
                disabled={
                  isProcessing || isLoadingTokens || tokenOptions.length === 0
                }
                aria-label={`${displayTokenLabel} amount`}
                className="w-full border-none bg-transparent text-[24px] font-extrabold leading-[24px] text-white placeholder:text-[#4D4D4D] focus-visible:outline-none focus-visible:ring-0 disabled:cursor-not-allowed disabled:opacity-70"
              />
              {/* <span className="text-[14px] font-semibold text-[#8C8C8C]">
              {usdEstimate}
            </span> */}
            </div>
            {activeChains.length > 0 ? (
              <ChainSelect
                chains={activeChains}
                value={selectedChainId}
                onValueChange={setSelectedChainId}
                disabled={isProcessing || activeChains.length === 0}
                isLoading={isLoadingTokens && !providedTokens}
              />
            ) : null}
          </div>
          <div className="mt-3 flex items-center justify-between text-white text-[12px] font-semibold">
            <span>Balance:</span>
            <div className="flex items-center gap-2">
              {isBalanceLoading ? (
                <span
                  aria-label="Loading balance"
                  className="flex h-4 w-4 items-center justify-center"
                >
                  <span className="h-full w-full animate-spin rounded-full border-2 border-white/40 border-t-transparent" />
                </span>
              ) : (
                <span>{`${balanceDisplay} ${balanceUnitLabel}`}</span>
              )}
              <button
                type="button"
                className="text-[12px] font-semibold bg-[linear-gradient(90deg,#33FC00_58.97%,#DBEE04_100%)] bg-clip-text text-transparent"
                onClick={handleMaxClick}
              >
                Max
              </button>
            </div>
          </div>
        </div>

        {tokensError ? (
          <p className="mb-4 break-words rounded-md bg-red-500/10 px-3 py-2 text-[12px] font-semibold text-red-400">
            Failed to load assets. Please try again.
          </p>
        ) : null}
        {executionError ? (
          <p className="mb-4 break-words rounded-md bg-red-500/10 px-3 py-2 text-[12px] font-semibold text-red-400">
            {executionError.message}
          </p>
        ) : null}

        <div className="mb-[16px] h-[72px] flex flex-col justify-end">
          <div className="mt-auto flex items-center gap-3 rounded-md bg-[linear-gradient(90deg,rgba(51,252,0,0.1)_58.97%,rgba(219,238,4,0.1)_100%)] px-4 py-2 text-sm font-medium text-white backdrop-blur-[10px] md:text-[14px] md:leading-5">
            <img
              src={infoIcon}
              alt=""
              className="h-4 w-4 flex-shrink-0 md:h-5 md:w-5"
            />
            <span className="bg-[linear-gradient(90deg,#33FC00_58.97%,#DBEE04_100%)] bg-clip-text text-transparent">
              Estimated deposit time for {activeChain?.name ?? "this chain"} is
              1~3 minutes
            </span>
          </div>
        </div>

        <Button
          type="submit"
          disabled={buttonDisabled}
          className="h-auto cursor-pointer rounded-md bg-[linear-gradient(90deg,#33FC00_58.97%,#DBEE04_100%)] px-6 py-3 text-[20px] font-extrabold text-[#121212] transition-transform duration-150 ease-out hover:-translate-y-0.5 hover:shadow-[0_12px_30px_rgba(51,252,0,0.35)] hover:brightness-105 active:translate-y-0 disabled:cursor-not-allowed disabled:hover:translate-y-0 disabled:hover:shadow-none"
        >
          {buttonLabel}
        </Button>
      </form>
      {toastMessage ? (
        <div className="pointer-events-none absolute -bottom-12 left-0 right-0 z-50 flex justify-center px-4">
          <div className="pointer-events-auto max-w-md rounded-md border border-[#33FC00] bg-[#121212]/90 px-5 py-3 text-center text-[12px] font-semibold text-[#33FC00] shadow-lg">
            {toastMessage}
          </div>
        </div>
      ) : null}
    </div>
  );
}
