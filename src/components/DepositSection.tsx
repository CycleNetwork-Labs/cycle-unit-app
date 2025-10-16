import * as React from "react";
import { useConnectModal } from "@rainbow-me/rainbowkit";
import { useAccount } from "wagmi";

import infoIcon from "../img/info.svg";
import { mockTokenList } from "../lib/mockTokens";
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

  const availableTokens = React.useMemo(
    () => (tokens && tokens.length > 0 ? tokens : mockTokenList),
    [tokens]
  );

  const tokenOptions = React.useMemo(
    () =>
      availableTokens.map(({ value, label, icon }) => ({
        value,
        label,
        icon,
      })),
    [availableTokens]
  );

  const [selectedTokenValue, setSelectedTokenValue] = React.useState<string>(
    () => tokenOptions[0]?.value ?? ""
  );
  const [amount, setAmount] = React.useState("");

  React.useEffect(() => {
    if (
      selectedTokenValue &&
      tokenOptions.some((token) => token.value === selectedTokenValue)
    ) {
      return;
    }
    setSelectedTokenValue(tokenOptions[0]?.value ?? "");
  }, [selectedTokenValue, tokenOptions]);

  const activeToken = React.useMemo(
    () =>
      availableTokens.find((token) => token.value === selectedTokenValue) ??
      availableTokens[0],
    [availableTokens, selectedTokenValue]
  );

  const activeChains = React.useMemo(
    () => activeToken?.chains ?? [],
    [activeToken?.chains]
  );

  const [selectedChainId, setSelectedChainId] = React.useState<string>(
    () => activeChains[0]?.id ?? ""
  );

  React.useEffect(() => {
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
    setSelectedChainId(availableChainIds[0]);
  }, [activeChains, selectedChainId]);

  const activeChain = React.useMemo<SupportedChain | undefined>(() => {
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
    : "Deposit";

  const amountIsValid = React.useMemo(() => isPositiveNumber(amount), [amount]);

  const buttonDisabled =
    isConnected &&
    (isProcessing || !amountIsValid || !activeToken || !activeChain);

  const usdEstimate = React.useMemo(() => {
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

  const handleSubmit = React.useCallback(
    (event: React.FormEvent<HTMLFormElement>) => {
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

  const amountId = React.useId();
  const balanceAmount = activeToken?.balance ?? "0.00";
  const balanceDisplay = `${balanceAmount} ${displayTokenLabel}`;

  const handleMaxClick = React.useCallback(() => {
    if (balanceAmount) {
      setAmount(balanceAmount);
    }
  }, [balanceAmount]);

  return (
    <form className="flex flex-col" onSubmit={handleSubmit}>
      {tokenOptions.length > 0 ? (
        <TokenSelect
          tokens={tokenOptions}
          value={selectedTokenValue || undefined}
          onValueChange={setSelectedTokenValue}
        />
      ) : null}

      <div className="rounded-[12px] border border-[#707070] bg-[#1c1c1c] px-3 py-3 mb-4 mt-[16px]">
        <div className="flex items-start justify-between gap-4">
          <div className="flex flex-1 flex-col">
            <input
              id={amountId}
              inputMode="decimal"
              placeholder="0.00"
              value={amount}
              onChange={(event) => setAmount(event.currentTarget.value)}
              disabled={isProcessing}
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
