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
import { useAccount, useSignTypedData, useSwitchChain } from "wagmi";
import { formatUnits, parseUnits, type Address } from "viem";

import { useAppAssets } from "../hooks/useAppAssets";
import { useWithdrawBalances } from "../hooks/useWithdrawBalances";
import type { WithdrawTokenBalance } from "../types/hooks/useWithdrawBalances";
import { submitWithdrawRequest } from "../lib/api";
import { isPositiveNumber, isValidDecimalInput } from "../lib/utils";
import type { WithdrawAction } from "../types/transaction";
import type { SupportedChain, TokenWithChains } from "../types/token";
import { Button } from "../ui/button";
import { ChainSelect } from "./ChainSelect";
import { TokenSelect } from "./TokenSelect";

const WITHDRAW_EIP712_DOMAIN_NAME = "Cycle Network";
const WITHDRAW_EIP712_DOMAIN_VERSION = "1";
const ZERO_ADDRESS: Address = "0x0000000000000000000000000000000000000000";
const SUCCESS_TOAST_DURATION_MS = 3200;

interface WithdrawSectionProps {
  tokenSymbol: string;
  appId?: string;
  tokens?: TokenWithChains[];
  isProcessing: boolean;
  onWithdraw?: (action: WithdrawAction) => void;
  vaultChainId?: number;
  apiBaseUrl: string;
}

export function WithdrawSection({
  tokenSymbol,
  appId,
  tokens,
  isProcessing,
  onWithdraw,
  vaultChainId,
  apiBaseUrl,
}: WithdrawSectionProps) {
  const { address, isConnected, chainId } = useAccount();
  const { signTypedDataAsync } = useSignTypedData();
  const { switchChainAsync } = useSwitchChain();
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
  const [selectedChainId, setSelectedChainId] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [requestError, setRequestError] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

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
  }, [activeChains, selectedChainId]);

  const activeChain = useMemo<SupportedChain | undefined>(() => {
    if (selectedChainId) {
      return activeChains.find((chain) => chain.id === selectedChainId);
    }
    return activeChains[0];
  }, [activeChains, selectedChainId]);

  const {
    balances: withdrawBalances,
    isLoading: isBalanceLoading,
    error: withdrawBalancesError,
    refetch: balanceRefetch,
  } = useWithdrawBalances(address, {
    baseUrl: apiBaseUrl,
    enabled: isConnected,
  });

  const balanceRefetchRef = useRef(balanceRefetch);
  useEffect(() => {
    balanceRefetchRef.current = balanceRefetch;
  }, [balanceRefetch]);

  useEffect(() => {
    setAmount("");
    setRequestError(null);
  }, [activeToken?.value]);

  const previousTokenRef = useRef<string | undefined>(undefined);

  useEffect(() => {
    const currentToken = activeToken?.value;
    if (!currentToken) {
      previousTokenRef.current = undefined;
      return;
    }

    if (previousTokenRef.current === currentToken) {
      return;
    }

    previousTokenRef.current = currentToken;
    void balanceRefetchRef.current?.();
  }, [activeToken?.value]);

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
    if (!isConnected) {
      return;
    }
    void balanceRefetchRef.current?.();
  }, [isConnected]);

  const balanceBySymbol = useMemo(() => {
    const map = new Map<string, WithdrawTokenBalance>();
    withdrawBalances.forEach((item) => {
      const key = createSymbolKey(item.tokenSymbol);
      if (key) {
        map.set(key, item);
      }
    });
    return map;
  }, [withdrawBalances]);

  const symbolKeys = useMemo(
    () => collectTokenSymbolKeys(activeToken),
    [activeToken]
  );

  const activeTokenBalance = useMemo<WithdrawTokenBalance | undefined>(() => {
    for (const key of symbolKeys) {
      const balance = balanceBySymbol.get(key);
      if (balance) {
        return balance;
      }
    }
    return undefined;
  }, [balanceBySymbol, symbolKeys]);

  const displayTokenLabel = activeToken?.label ?? tokenSymbol;
  const balanceUnitLabel = activeTokenBalance?.tokenSymbol ?? displayTokenLabel;

  const balanceAmount =
    activeTokenBalance?.tokenAmountFormatted ?? activeToken?.balance ?? "0";

  const withdrawableAmount = useMemo(() => {
    if (!activeTokenBalance) {
      return balanceAmount;
    }
    if (
      !symbolsEqual(
        activeTokenBalance.tokenSymbol,
        activeTokenBalance.feeSymbol
      )
    ) {
      return activeTokenBalance.tokenAmountFormatted;
    }
    const adjustedFee = alignAmountDecimals(
      activeTokenBalance.feeAmountRaw,
      activeTokenBalance.feeDecimals,
      activeTokenBalance.tokenDecimals
    );
    const tokenAmountRaw = activeTokenBalance.tokenAmountRaw;
    const withdrawableRaw =
      tokenAmountRaw > adjustedFee ? tokenAmountRaw - adjustedFee : 0n;
    return formatAmountWithDecimals(
      withdrawableRaw,
      activeTokenBalance.tokenDecimals
    );
  }, [activeTokenBalance, balanceAmount]);

  const transactionFeeAmount = activeTokenBalance?.feeAmountFormatted ?? "0";
  const transactionFeeSymbol =
    activeTokenBalance?.feeSymbol ?? displayTokenLabel;

  const destinationChainId = getNumericChainId(activeChain);
  const resolvedVaultChainId = resolveVaultChainId(vaultChainId);
  const hasSigner = typeof signTypedDataAsync === "function";
  const isSubmitProcessing = isProcessing || isSubmitting;

  const buttonLabel = !isConnected
    ? "Connect Wallet"
    : isSubmitProcessing
    ? "Processing…"
    : isLoadingTokens
    ? "Loading…"
    : "Withdraw";

  const amountIsValid = useMemo(() => isPositiveNumber(amount), [amount]);

  const handleAmountChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => {
      const nextValue = event.currentTarget.value;
      if (isValidDecimalInput(nextValue)) {
        setAmount(nextValue);
        if (requestError) {
          setRequestError(null);
        }
      }
    },
    [requestError]
  );

  const buttonDisabled =
    isConnected &&
    (isSubmitProcessing ||
      isLoadingTokens ||
      isBalanceLoading ||
      !amountIsValid ||
      !activeToken ||
      !activeChain ||
      destinationChainId === null ||
      resolvedVaultChainId === null ||
      !hasSigner);

  const handleSubmit = useCallback(
    async (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      if (!isConnected) {
        openConnectModal?.();
        return;
      }
      if (
        isSubmitProcessing ||
        !amountIsValid ||
        !activeToken ||
        !activeChain ||
        destinationChainId === null ||
        resolvedVaultChainId === null ||
        !hasSigner ||
        !address
      ) {
        return;
      }
      const tokenDecimals = resolveTokenDecimals(
        activeToken,
        activeChain,
        activeTokenBalance
      );
      const tokenSymbolForMessage = resolveTokenSymbol(
        activeToken,
        activeTokenBalance,
        tokenSymbol
      );
      if (!tokenSymbolForMessage) {
        setRequestError("Missing token symbol for withdrawal.");
        return;
      }
      let rawAmount: bigint;
      try {
        rawAmount = parseUnits(amount, tokenDecimals);
      } catch {
        setRequestError("Invalid amount format.");
        return;
      }
      if (rawAmount <= 0n) {
        setRequestError("Amount must be greater than zero.");
        return;
      }
      const timestamp = Math.floor(Date.now() / 1000);
      if (!signTypedDataAsync) {
        setRequestError("Wallet does not support typed data signing.");
        return;
      }

      const withdrawMessage = {
        tokenSymbol: tokenSymbolForMessage,
        amount: rawAmount.toString(),
        destinationChainId,
        chainId: resolvedVaultChainId,
        timestamp,
      };

      const typedDomain = {
        name: WITHDRAW_EIP712_DOMAIN_NAME,
        version: WITHDRAW_EIP712_DOMAIN_VERSION,
        chainId: BigInt(resolvedVaultChainId),
        verifyingContract: ZERO_ADDRESS,
      } as const;

      const typedTypes = {
        EIP712Domain: [
          { name: "name", type: "string" },
          { name: "version", type: "string" },
          { name: "chainId", type: "uint256" },
          { name: "verifyingContract", type: "address" },
        ],
        Withdraw: [
          { name: "tokenSymbol", type: "string" },
          { name: "amount", type: "uint256" },
          { name: "destinationChainId", type: "uint256" },
          { name: "chainId", type: "uint256" },
          { name: "timestamp", type: "uint256" },
        ],
      } as const;

      const typedMessage = {
        tokenSymbol: withdrawMessage.tokenSymbol,
        amount: rawAmount,
        destinationChainId: BigInt(withdrawMessage.destinationChainId),
        chainId: BigInt(withdrawMessage.chainId),
        timestamp: BigInt(withdrawMessage.timestamp),
      } as const;

      if (process.env.NODE_ENV !== "production") {
        // eslint-disable-next-line no-console
        console.log("[Withdraw] Signing payload", {
          domain: typedDomain,
          types: typedTypes,
          primaryType: "Withdraw",
          message: typedMessage,
        });
      }

      setIsSubmitting(true);
      setRequestError(null);

      try {
        // Check if user is on the correct chain, switch if needed
        if (chainId !== resolvedVaultChainId) {
          try {
            await switchChainAsync({ chainId: resolvedVaultChainId });
          } catch (switchError) {
            setRequestError(
              "Please switch to the required network to continue."
            );
            setIsSubmitting(false);
            return;
          }
        }

        const signature = await signTypedDataAsync({
          domain: typedDomain,
          types: typedTypes,
          primaryType: "Withdraw",
          message: typedMessage,
        });
        const response = await submitWithdrawRequest({
          payload: {
            userAddress: address,
            message: withdrawMessage,
            signature,
          },
          baseUrl: apiBaseUrl,
        });

        if (response.code === 0) {
          setToastMessage("Withdraw request submitted.");
          const withdrawAction = {
            amount,
            token: activeToken,
            chain: activeChain,
          };
          const onWithdrawResult = onWithdraw?.(withdrawAction);
          setAmount("");
          const balanceRefreshPromise =
            balanceRefetchRef.current?.() ?? Promise.resolve();
          await Promise.all([
            Promise.resolve(onWithdrawResult),
            balanceRefreshPromise,
          ]);
        } else {
          setRequestError(
            response.message || "Failed to submit withdraw request."
          );
        }
      } catch (error) {
        if (error instanceof Error) {
          setRequestError(error.message);
        } else {
          setRequestError("Failed to submit withdraw request.");
        }
      } finally {
        setIsSubmitting(false);
      }
    },
    [
      address,
      activeChain,
      activeToken,
      activeTokenBalance,
      amount,
      amountIsValid,
      apiBaseUrl,
      chainId,
      destinationChainId,
      isConnected,
      isSubmitProcessing,
      hasSigner,
      onWithdraw,
      openConnectModal,
      resolvedVaultChainId,
      signTypedDataAsync,
      switchChainAsync,
      tokenSymbol,
    ]
  );

  const amountId = useId();
  const handleMaxClick = useCallback(() => {
    if (!withdrawableAmount) {
      return;
    }
    const numeric = Number(withdrawableAmount);
    if (Number.isFinite(numeric) && numeric > 0) {
      setAmount(withdrawableAmount);
    }
  }, [withdrawableAmount]);

  const balanceDisplayText = `${balanceAmount} ${balanceUnitLabel}`;
  const withdrawableDisplayText = `${withdrawableAmount} ${balanceUnitLabel}`;
  const transactionFeeDisplayText = `${transactionFeeAmount} ${transactionFeeSymbol}`;

  return (
    <div className="relative">
      <form className="flex flex-col" onSubmit={handleSubmit}>
        <TokenSelect
          tokens={tokenOptions}
          value={selectedTokenValue}
          onValueChange={setSelectedTokenValue}
          disabled={isSubmitProcessing || tokenOptions.length === 0}
          isLoading={isLoadingTokens && !providedTokens}
        />
        {!isLoadingTokens && tokenOptions.length === 0 ? (
          <p className="mt-2 text-xs font-semibold text-[#8C8C8C]">
            No tokens available for this app. Update supported tokens to enable
            withdrawals.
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
                onChange={handleAmountChange}
                disabled={
                  isSubmitProcessing ||
                  isLoadingTokens ||
                  tokenOptions.length === 0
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
                disabled={isSubmitProcessing || activeChains.length === 0}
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
                <span>{balanceDisplayText}</span>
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
        {withdrawBalancesError ? (
          <p className="mb-4 break-words rounded-md bg-red-500/10 px-3 py-2 text-[12px] font-semibold text-red-400">
            Failed to load balances. Please try again.
          </p>
        ) : null}
        {requestError ? (
          <p className="mb-4 break-words rounded-md bg-red-500/10 px-3 py-2 text-[12px] font-semibold text-red-400">
            {requestError}
          </p>
        ) : null}

        <div className="mb-[16px] flex h-[72px] flex-col gap-3 text-[12px] font-semibold text-white">
          <div className="flex items-center justify-between">
            <span className="text-[#707070]">Withdrawable amount</span>
            <span>{withdrawableDisplayText}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[#707070]">Transaction fee</span>
            <span>{transactionFeeDisplayText}</span>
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

function collectTokenSymbolKeys(token?: TokenWithChains): string[] {
  if (!token) {
    return [];
  }

  const keys: string[] = [];
  const seen = new Set<string>();

  const push = (value?: string) => {
    const key = createSymbolKey(value);
    if (!key || seen.has(key)) {
      return;
    }
    seen.add(key);
    keys.push(key);
  };

  push(token.tokenSymbol);
  push(token.label);
  if (token.value && !token.value.toLowerCase().startsWith("0x")) {
    push(token.value);
  }
  token.chains?.forEach((chain) => {
    push(chain.tokenSymbol);
  });

  return keys;
}

function createSymbolKey(value?: string): string | null {
  if (typeof value !== "string") {
    return null;
  }
  const trimmed = value.trim();
  if (!trimmed) {
    return null;
  }
  return trimmed.toLowerCase();
}

function symbolsEqual(a?: string, b?: string): boolean {
  const keyA = createSymbolKey(a);
  const keyB = createSymbolKey(b);
  if (!keyA || !keyB) {
    return false;
  }
  return keyA === keyB;
}

function alignAmountDecimals(
  amount: bigint,
  fromDecimals: number,
  toDecimals: number
): bigint {
  if (fromDecimals === toDecimals) {
    return amount;
  }

  if (fromDecimals < toDecimals) {
    const diff = BigInt(toDecimals - fromDecimals);
    return amount * 10n ** diff;
  }

  const diff = BigInt(fromDecimals - toDecimals);
  if (diff === 0n) {
    return amount;
  }
  return amount / 10n ** diff;
}

function formatAmountWithDecimals(value: bigint, decimals: number): string {
  try {
    return formatUnits(value, decimals);
  } catch {
    return "0";
  }
}

function resolveTokenDecimals(
  token: TokenWithChains | undefined,
  chain: SupportedChain | undefined,
  balance: WithdrawTokenBalance | undefined
): number {
  const candidates = [balance?.tokenDecimals, token?.decimals, chain?.decimals];
  for (const candidate of candidates) {
    if (
      typeof candidate === "number" &&
      Number.isFinite(candidate) &&
      candidate >= 0
    ) {
      return candidate;
    }
  }
  return 18;
}

function resolveTokenSymbol(
  token: TokenWithChains | undefined,
  balance: WithdrawTokenBalance | undefined,
  fallback: string
): string | null {
  const candidates = [
    balance?.tokenSymbol,
    token?.tokenSymbol,
    token?.label,
    fallback,
  ];
  for (const candidate of candidates) {
    if (typeof candidate === "string" && candidate.trim() !== "") {
      return candidate.trim();
    }
  }
  return null;
}

function getNumericChainId(chain: SupportedChain | undefined): number | null {
  if (!chain) {
    return null;
  }
  const { chainId } = chain;
  if (typeof chainId === "number" && Number.isFinite(chainId)) {
    return chainId;
  }
  return null;
}

function resolveVaultChainId(value: number | undefined): number | null {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }
  return null;
}
