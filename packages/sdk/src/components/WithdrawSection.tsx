import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { useConnectModal } from "@rainbow-me/rainbowkit";
import { useAccount } from "wagmi";

import { useAppAssets } from "../hooks/useAppAssets";
import { useTokenBalance } from "../hooks/useTokenBalance";
import { isPositiveNumber } from "../lib/utils";
import type { WithdrawAction } from "../types/transaction";
import type { SupportedChain, TokenWithChains } from "../types/token";
import { Button } from "../ui/button";
import { ChainSelect } from "./ChainSelect";
import { TokenSelect } from "./TokenSelect";

interface WithdrawSectionProps {
  tokenSymbol: string;
  appId?: string;
  tokens?: TokenWithChains[];
  isProcessing: boolean;
  onWithdraw?: (action: WithdrawAction) => void;
}

export function WithdrawSection({
  tokenSymbol,
  appId,
  tokens,
  isProcessing,
  onWithdraw,
}: WithdrawSectionProps) {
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
  const balanceUnitLabel = activeChain?.tokenName ?? displayTokenLabel;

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

  const buttonLabel = !isConnected
    ? "Connect Wallet"
    : isProcessing
    ? "Processing…"
    : isLoadingTokens
    ? "Loading…"
    : "Withdraw";

  const amountIsValid = useMemo(() => isPositiveNumber(amount), [amount]);

  const buttonDisabled =
    isConnected &&
    (isProcessing ||
      isLoadingTokens ||
      isBalanceLoading ||
      !amountIsValid ||
      !activeToken ||
      !activeChain);

  const handleSubmit = useCallback(
    (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      if (!isConnected) {
        openConnectModal?.();
        return;
      }
      if (isProcessing || !amountIsValid || !activeToken || !activeChain) {
        return;
      }
      onWithdraw?.({
        amount,
        token: activeToken,
        chain: activeChain,
      });
      void balanceRefetchRef.current?.();
      setAmount("");
    },
    [
      activeChain,
      activeToken,
      amount,
      amountIsValid,
      isConnected,
      isProcessing,
      onWithdraw,
      openConnectModal,
    ]
  );

  const amountId = useId();
  const balanceAmount = walletBalance ?? activeToken?.balance ?? "0";
  const balanceDisplay = walletBalanceFormatted ?? balanceAmount ?? "0";

  const handleMaxClick = useCallback(() => {
    if (balanceAmount && Number(balanceAmount) > 0) {
      setAmount(balanceAmount);
    }
  }, [balanceAmount]);

  return (
    <form className="flex flex-col" onSubmit={handleSubmit}>
      <TokenSelect
        tokens={tokenOptions}
        value={selectedTokenValue || undefined}
        onValueChange={setSelectedTokenValue}
        disabled={isProcessing || tokenOptions.length === 0}
        isLoading={isLoadingTokens && !providedTokens}
      />
      {!isLoadingTokens && tokenOptions.length === 0 ? (
        <p className="mt-2 text-xs font-semibold text-[#8C8C8C]">
          No tokens available for this app. Update supported tokens to enable withdrawals.
        </p>
      ) : null}

      <div className="rounded-[12px] border border-[#707070] bg-[#1c1c1c] px-3 py-3 mt-[16px] mb-4">
        <div className="flex items-start justify-between gap-4">
          <div className="flex flex-1 flex-col">
            <input
              id={amountId}
              inputMode="decimal"
              placeholder="0.00"
              value={amount}
              onChange={(event) => setAmount(event.currentTarget.value)}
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
              value={selectedChainId || undefined}
              onValueChange={setSelectedChainId}
              disabled={isProcessing || activeChains.length === 0}
              isLoading={isLoadingTokens && !providedTokens}
            />
          ) : null}
        </div>
        <div className="mt-3 flex items-center justify-between text-[12px] font-semibold text-white">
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

      <div className="mb-[16px] flex h-[72px] flex-col gap-3 text-[12px] font-semibold text-white">
        <div className="flex items-center justify-between">
          <span className="text-[#707070]">Withdrawable amount</span>
          <span>{balanceDisplay}</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-[#707070]">Transaction fee</span>
          <span>{`0.00 ${displayTokenLabel} (0.00 USD)`}</span>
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
  );
}
