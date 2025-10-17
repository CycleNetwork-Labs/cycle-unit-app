import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useState,
  type FormEvent,
} from "react";
import { useConnectModal } from "@rainbow-me/rainbowkit";
import { useAccount } from "wagmi";

import infoIcon from "../img/info.svg";
import { useVaultAssets } from "../hooks/useVaultAssets";
import { isPositiveNumber } from "../lib/utils";
import type { DepositAction } from "../types/transaction";
import type { SupportedChain, TokenWithChains } from "../types/token";
import { Button } from "../ui/button";
import { ChainSelect } from "./ChainSelect";
import { TokenSelect } from "./TokenSelect";

interface DepositSectionProps {
  tokenSymbol: string;
  tokens?: TokenWithChains[];
  isProcessing: boolean;
  onDeposit?: (action: DepositAction) => void;
}

export function DepositSection({
  tokenSymbol,
  tokens,
  isProcessing,
  onDeposit,
}: DepositSectionProps) {
  const { isConnected } = useAccount();
  const { openConnectModal } = useConnectModal();

  const providedTokens = tokens && tokens.length > 0 ? tokens : undefined;

  const {
    tokens: fetchedTokens,
    isLoading: isLoadingTokens,
    error: tokensError,
  } = useVaultAssets("0xtestvault", {
    enabled: !providedTokens,
  });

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

  const hasTokenOptions = tokenOptions.length > 0;
  const shouldShowInitialLoader =
    !providedTokens && isLoadingTokens && !hasTokenOptions && !tokensError;

  const activeChain = useMemo<SupportedChain | undefined>(() => {
    if (selectedChainId) {
      return activeChains.find((chain) => chain.id === selectedChainId);
    }
    return activeChains[0];
  }, [activeChains, selectedChainId]);

  const displayTokenLabel = activeToken?.label ?? tokenSymbol;

  const buttonLabel = !isConnected
    ? "Connect Wallet"
    : isProcessing
    ? "Processing…"
    : isLoadingTokens
    ? "Loading…"
    : "Deposit";

  const amountIsValid = useMemo(() => isPositiveNumber(amount), [amount]);

  const buttonDisabled =
    isConnected &&
    (isProcessing ||
      isLoadingTokens ||
      !amountIsValid ||
      !activeToken ||
      !activeChain);

  const usdEstimate = useMemo(() => {
    const price = activeToken?.usdPrice;
    const numericAmount = Number(amount);
    if (!price || Number.isNaN(numericAmount) || numericAmount <= 0) {
      return "~$0.00";
    }
    const formatted = (numericAmount * price).toLocaleString(undefined, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
    return `~$${formatted}`;
  }, [activeToken?.usdPrice, amount]);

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
      onDeposit?.({
        amount,
        token: activeToken,
        chain: activeChain,
      });
      setAmount("");
    },
    [
      activeChain,
      activeToken,
      amount,
      amountIsValid,
      isConnected,
      isProcessing,
      onDeposit,
      openConnectModal,
    ]
  );

  const amountId = useId();
  const balanceAmount = activeToken?.balance ?? "0.00";
  const balanceDisplay = `${balanceAmount} ${displayTokenLabel}`;

  const handleMaxClick = useCallback(() => {
    if (balanceAmount) {
      setAmount(balanceAmount);
    }
  }, [balanceAmount]);

  if (shouldShowInitialLoader) {
    return <SectionLoading label="Loading assets…" />;
  }

  return (
    <form className="flex flex-col" onSubmit={handleSubmit}>
      <TokenSelect
        tokens={tokenOptions}
        value={selectedTokenValue || undefined}
        onValueChange={setSelectedTokenValue}
        disabled={isProcessing || isLoadingTokens || tokenOptions.length === 0}
      />

      <div className="rounded-[12px] border border-[#707070] bg-[#1c1c1c] px-3 py-3 mb-4 mt-[16px]">
        {tokensError ? (
          <p className="mb-3 rounded-md bg-red-500/10 px-3 py-2 text-[12px] font-semibold text-red-400">
            Failed to load assets. Please try again.
          </p>
        ) : null}
        <div className="flex items-start justify-between gap-4">
          <div className="flex flex-1 flex-col">
            <input
              id={amountId}
              inputMode="decimal"
              placeholder="0.00"
              value={amount}
              onChange={(event) => setAmount(event.currentTarget.value)}
              disabled={isProcessing || isLoadingTokens || tokenOptions.length === 0}
              aria-label={`${displayTokenLabel} amount`}
              className="w-full border-none bg-transparent text-[24px] font-extrabold leading-[24px] text-white placeholder:text-[#4D4D4D] focus-visible:outline-none focus-visible:ring-0 disabled:cursor-not-allowed disabled:opacity-70"
            />
            <span className="text-[14px] font-semibold text-[#8C8C8C]">
              {usdEstimate}
            </span>
          </div>
          {activeChains.length > 0 ? (
            <ChainSelect
              chains={activeChains}
              value={selectedChainId || undefined}
              onValueChange={setSelectedChainId}
              disabled={isProcessing || isLoadingTokens}
            />
          ) : null}
        </div>
        <div className="mt-3 flex items-center justify-between text-white text-[12px] font-semibold">
          <span>Balance:</span>
          <div className="flex items-center gap-2">
            <span>{balanceDisplay}</span>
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

      <div className="mb-[24px] mt-auto flex h-[72px] items-center gap-3 rounded-md bg-[linear-gradient(90deg,rgba(51,252,0,0.1)_58.97%,rgba(219,238,4,0.1)_100%)] px-4 py-2 text-sm font-medium text-white backdrop-blur-[10px] md:text-[14px] md:leading-5">
        <img
          src={infoIcon}
          alt=""
          className="h-4 w-4 flex-shrink-0 md:h-5 md:w-5"
        />
        <span className="bg-[linear-gradient(90deg,#33FC00_58.97%,#DBEE04_100%)] bg-clip-text text-transparent">
          Estimated deposit time for Base is 1~3 minutes
        </span>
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

interface SectionLoadingProps {
  label: string;
}

function SectionLoading({ label }: SectionLoadingProps) {
  return (
    <div className="flex flex-col gap-4">
      <div className="rounded-[12px] border border-[#707070] bg-[#1c1c1c] px-6 py-10 text-center text-sm font-semibold text-[#8C8C8C]">
        <div className="flex items-center justify-center gap-3">
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#8C8C8C]/50 border-t-transparent" />
          <span>{label}</span>
        </div>
      </div>
    </div>
  );
}
