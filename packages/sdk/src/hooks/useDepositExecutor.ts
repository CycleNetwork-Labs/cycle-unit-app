import { useCallback, useEffect, useRef, useState } from "react";
import {
  encodeFunctionData,
  parseUnits,
  isAddress,
  publicActions,
  type Abi,
  type Address,
  type WalletClient,
  type Hex,
} from "viem";
import {
  useAccount,
  useSwitchChain,
  useWalletClient,
  useWaitForTransactionReceipt,
} from "wagmi";

import { DEFAULT_PRIMARY_CHAIN_ID } from "../constants/contracts";
import type { ChainContractsConfig } from "../constants/contracts";
import { fetchCommonChains } from "../lib/api";
import type { CommonChainDto } from "../types/api";
import { ZERO_ADDRESS } from "../lib/constants";
import {
  cycleAssetAbi,
  estimateBridgeAbi,
  erc20Abi,
  vaultAbi,
} from "../integrations/wagmi/abi";
import type { DepositAction } from "../types/transaction";
import type { SupportedChain, TokenWithChains } from "../types/token";

const UNKNOWN_ERROR_MESSAGE = "Transaction failed. Please try again.";

interface DepositExecutorOptions {
  vaultChainId?: number;
  vaultAddress?: string;
  contractMap?: Record<number, ChainContractsConfig>;
  onComplete?: (action: DepositAction) => void;
  apiBaseUrl: string;
}

interface ExecuteDepositParams {
  amount: string;
  token: TokenWithChains;
  chain: SupportedChain;
}

interface DepositExecutorResult {
  execute: (params: ExecuteDepositParams) => Promise<void>;
  isExecuting: boolean;
  error: Error | null;
}

type AppWalletClient = WalletClient<any, any, any>;
type WriteContractParams = Parameters<AppWalletClient["writeContract"]>[0];
type WriteContractRequest = {
  address: Address;
  abi: Abi;
  functionName: string;
  args?: readonly unknown[];
  value?: bigint;
  account?: Address | null;
};

export function useDepositExecutor(
  options: DepositExecutorOptions
): DepositExecutorResult {
  const baseUrl = options.apiBaseUrl;
  const vaultChainId = options.vaultChainId ?? DEFAULT_PRIMARY_CHAIN_ID;
  const contractOverrides = options.contractMap;
  const vaultAddressOverride = options.vaultAddress;
  const onComplete = options.onComplete;

  const { address } = useAccount();
  const { switchChainAsync } = useSwitchChain();
  const walletClientQuery = useWalletClient();

  const [pendingTransaction, setPendingTransaction] = useState<{
    hash: Hex;
    chainId?: number;
  } | null>(null);
  const pendingResolverRef = useRef<{
    resolve: () => void;
    reject: (error: Error) => void;
  } | null>(null);

  const waitForReceiptQuery = useWaitForTransactionReceipt({
    hash: pendingTransaction?.hash ?? undefined,
    confirmations: 1,
    query: {
      enabled: Boolean(pendingTransaction?.hash),
      refetchInterval: 1_000,
    },
  });

  const waitForTransactionCompletion = useCallback(
    (hash: Hex, chainId?: number) =>
      new Promise<void>((resolve, reject) => {
        pendingResolverRef.current = { resolve, reject };
        setPendingTransaction({ hash, chainId });
      }),
    []
  );

  useEffect(() => {
    if (!pendingTransaction || !pendingResolverRef.current) {
      return;
    }

    if (waitForReceiptQuery.isError) {
      const error =
        (waitForReceiptQuery.error as Error | undefined) ??
        new Error("Transaction failed.");
      pendingResolverRef.current.reject(error);
      pendingResolverRef.current = null;
      setPendingTransaction(null);
      return;
    }

    if (waitForReceiptQuery.isSuccess) {
      pendingResolverRef.current.resolve();
      pendingResolverRef.current = null;
      setPendingTransaction(null);
    }
  }, [
    pendingTransaction,
    waitForReceiptQuery.isError,
    waitForReceiptQuery.isSuccess,
    waitForReceiptQuery.error,
  ]);

  useEffect(() => {
    return () => {
      if (pendingResolverRef.current) {
        pendingResolverRef.current.reject(
          new Error("Transaction listener unmounted.")
        );
        pendingResolverRef.current = null;
      }
      setPendingTransaction(null);
    };
  }, []);

  const [isExecuting, setIsExecuting] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const execute = useCallback(
    async ({ amount, token, chain }: ExecuteDepositParams) => {
      if (!address) {
        throw new Error("Connect your wallet before depositing.");
      }
      if (!chain.chainId) {
        throw new Error("Selected chain is missing configuration.");
      }
      const sourceChainId = chain.chainId;
      let workingClient = walletClientQuery.data as AppWalletClient | undefined;

      // In some cases, wagmi may not have produced a wallet client yet even if
      // the account is connected (fresh page load, immediate click after connect,
      // connector still initializing, etc.). Try to recover by refetching and
      // proactively switching to the intended chain before giving up.
      if (!workingClient) {
        try {
          const refreshed = (await walletClientQuery.refetch?.())?.data;
          workingClient = refreshed as AppWalletClient | undefined;
        } catch {
          // no-op; we will try a chain switch fallback next
        }
      }
      if (!workingClient && switchChainAsync && sourceChainId) {
        try {
          await switchChainAsync({ chainId: sourceChainId });
          const refreshed = (await walletClientQuery.refetch?.())?.data;
          workingClient = (refreshed ?? walletClientQuery.data) as
            | AppWalletClient
            | undefined;
        } catch {
          // ignore and fall through to final error below
        }
      }
      if (!workingClient) {
        throw new Error("Wallet client unavailable. Connect your wallet.");
      }

      setIsExecuting(true);
      setError(null);

      try {
        if (workingClient.chain?.id !== sourceChainId && switchChainAsync) {
          await switchChainAsync({ chainId: sourceChainId });
          const refreshed = (await walletClientQuery.refetch?.())?.data;
          workingClient = (refreshed ??
            walletClientQuery.data ??
            workingClient) as AppWalletClient | undefined;
        }

        if (!workingClient) {
          throw new Error(
            "Unable to resolve wallet client for the selected chain."
          );
        }

        const activeClient = workingClient;
        const defaultAccount = activeClient.account ?? address ?? null;
        const extendedClient = activeClient.extend(publicActions);
        const sendTransaction = async (
          request: WriteContractRequest,
          options?: { trackReceipt?: boolean; chainId?: number }
        ) => {
          const hash = await activeClient.writeContract({
            ...request,
            chain: activeClient.chain ?? null,
            account: request.account ?? defaultAccount ?? undefined,
          } as WriteContractParams);
          const shouldTrack = options?.trackReceipt ?? false;
          const targetChainId =
            options?.chainId ?? activeClient.chain?.id ?? sourceChainId;
          if (shouldTrack) {
            await waitForTransactionCompletion(hash, targetChainId);
          } else {
            await extendedClient.waitForTransactionReceipt({
              hash,
            });
          }
          return hash;
        };
        const readContract = (request: {
          address: Address;
          abi: Abi;
          functionName: string;
          args?: readonly unknown[];
        }) => extendedClient.readContract(request);

        const decimals = chain.decimals ?? token.decimals ?? 18;
        const isPrimaryChain = sourceChainId === vaultChainId;

        const fallbackContracts =
          contractOverrides ?? ({} as Record<number, ChainContractsConfig>);
        const vaultAddress =
          normalizeAddressValue(vaultAddressOverride) ??
          normalizeAddressValue(fallbackContracts[vaultChainId]?.vault);
        if (!vaultAddress) {
          throw new Error("Vault contract is not configured.");
        }

        const tokenAddress = resolveTokenAddress(chain, token);
        const isNativeToken = !tokenAddress;

        // Use chain.decimals (local_decimals from the API) to parse the amount for the current network
        const parsedAmount = parseUnits(amount, decimals);

        if (isPrimaryChain) {
          await ensureApprovalIfNeeded({
            sendTransaction,
            readContract,
            owner: defaultAccount ?? address ?? null,
            tokenAddress,
            spender: vaultAddress,
            amount: parsedAmount,
            isNativeToken,
            chainId: sourceChainId,
          });

          // Log the current allowance for ERC-20 tokens to aid debugging
          if (!isNativeToken && tokenAddress && address) {
            try {
              const currentAllowance = (await readContract({
                address: tokenAddress,
                abi: erc20Abi,
                functionName: "allowance",
                args: [address, vaultAddress],
              })) as bigint;
              console.info("Current allowance before deposit", {
                token: tokenAddress,
                owner: address,
                spender: vaultAddress,
                allowance: currentAllowance.toString(),
                requiredAmount: parsedAmount.toString(),
              });
            } catch (error) {
              console.warn("Failed to read allowance before deposit", error);
            }
          }

          const depositRequest: WriteContractRequest = {
            address: vaultAddress,
            abi: vaultAbi,
            functionName: "deposit",
            args: [address, tokenAddress ?? ZERO_ADDRESS, parsedAmount],
          };
          if (isNativeToken) {
            depositRequest.value = parsedAmount;
          }

          console.info("Executing vault deposit", {
            contract: depositRequest.address,
            args: depositRequest.args,
            value: (depositRequest.value ?? 0n).toString(),
          });

          await sendTransaction(depositRequest, {
            trackReceipt: true,
            chainId: sourceChainId,
          });
        } else {
          const sourceFallback = fallbackContracts[sourceChainId];
          const destinationFallback = fallbackContracts[vaultChainId];
          const bridgeContract = resolveBridgeContract({
            chain,
            fallback: sourceFallback,
          });
          if (!bridgeContract) {
            throw new Error(
              "CycleAsset contract is not configured for the selected source chain."
            );
          }

          const destinationNetworkId =
            (await resolveVaultNetworkIdFromCommonChains(
              vaultChainId,
              baseUrl
            )) ??
            resolveDestinationNetworkId({
              chain,
              sourceFallback,
              destinationFallback,
            });
          if (destinationNetworkId === undefined) {
            throw new Error(
              "Destination network id is not configured for the selected source chain."
            );
          }

          const destinationVault = vaultAddress;

          const baseChainToken = token.chains.find(
            (entry) => entry.chainId === vaultChainId
          );
          const baseTokenAddress =
            resolveTokenAddress(baseChainToken, token) ?? ZERO_ADDRESS;

          const tokenId = resolveTokenId(chain, token);

          await ensureApprovalIfNeeded({
            sendTransaction,
            readContract,
            owner: defaultAccount ?? address ?? null,
            tokenAddress,
            spender: bridgeContract,
            amount: parsedAmount,
            isNativeToken,
            chainId: sourceChainId,
          });

          // Log the current allowance for ERC-20 tokens to aid debugging
          if (!isNativeToken && tokenAddress && address) {
            try {
              const currentAllowance = (await readContract({
                address: tokenAddress,
                abi: erc20Abi,
                functionName: "allowance",
                args: [address, bridgeContract],
              })) as bigint;
              console.info("Current allowance before bridgeToken", {
                token: tokenAddress,
                owner: address,
                spender: bridgeContract,
                allowance: currentAllowance.toString(),
                requiredAmount: parsedAmount.toString(),
              });
            } catch (error) {
              console.warn(
                "Failed to read allowance before bridgeToken",
                error
              );
            }
          }

          // Build callData for the destination chain vault deposit.
          // The amount must be encoded using the token decimals on the destination (vault) chain.
          // We prefer decimals from the token entry that matches the vaultChainId (sourced from the assets API),
          // and fall back to the general token decimals or 18 when unavailable.
          const destinationDecimals =
            baseChainToken?.decimals ?? token.decimals ?? 18;
          const parsedDestinationAmount = parseUnits(
            amount,
            destinationDecimals
          );

          const callData = encodeFunctionData({
            abi: vaultAbi,
            functionName: "deposit",
            args: [address, baseTokenAddress, parsedDestinationAmount],
          });

          const { feeAmount, estimationLogs } = await estimateBridgeFee({
            client: activeClient,
            cycleAsset: bridgeContract,
            destinationNetworkId,
            destinationVault,
            tokenId,
            amount: parsedAmount,
            callData,
            account: normalizeAddressValue(defaultAccount ?? address ?? null),
          });

          const bridgeRequest: WriteContractRequest = {
            address: bridgeContract,
            abi: cycleAssetAbi,
            functionName: "bridgeToken",
            args: [
              destinationNetworkId,
              destinationVault,
              tokenId,
              parsedAmount,
              callData,
              feeAmount,
            ],
          };
          if (isNativeToken) {
            bridgeRequest.value = parsedAmount + feeAmount;
          } else if (feeAmount > 0n) {
            bridgeRequest.value = feeAmount;
          }

          console.info("Executing bridgeToken", {
            contract: bridgeRequest.address,
            args: bridgeRequest.args,
            value: (bridgeRequest.value ?? 0n).toString(),
            estimationLogs,
          });

          await sendTransaction(bridgeRequest, {
            trackReceipt: true,
            chainId: sourceChainId,
          });
        }

        onComplete?.({
          amount,
          token,
          chain,
        });
      } catch (err) {
        const errorObject = err instanceof Error ? err : new Error(String(err));
        console.error("Deposit execution failed", errorObject);
        const publicMessage =
          errorObject.message?.split("\n")[0] ?? UNKNOWN_ERROR_MESSAGE;
        setError(new Error(publicMessage || UNKNOWN_ERROR_MESSAGE));
        throw errorObject;
      } finally {
        setIsExecuting(false);
      }
    },
    [
      address,
      contractOverrides,
      vaultAddressOverride,
      onComplete,
      vaultChainId,
      switchChainAsync,
      walletClientQuery,
      waitForTransactionCompletion,
      baseUrl,
    ]
  );

  return { execute, isExecuting, error };
}

function resolveTokenAddress(
  chain: SupportedChain | undefined,
  token: TokenWithChains
): Address | undefined {
  const candidate =
    chain?.contractAddress ??
    token.address ??
    (typeof token.value === "string" && isAddress(token.value)
      ? (token.value as Address)
      : undefined);

  if (!candidate || !isAddress(candidate)) {
    return undefined;
  }
  return candidate as Address;
}

function resolveTokenId(chain: SupportedChain, token: TokenWithChains): number {
  const candidates: Array<number | null> = [
    chain.tokenId ?? null,
    token.tokenId ?? null,
    parseIntSafe(token.value),
  ];
  for (const candidate of candidates) {
    if (candidate !== null) {
      return candidate;
    }
  }
  throw new Error("Unable to resolve token identifier for the selected asset.");
}

function parseIntSafe(value: string | number | undefined): number | null {
  if (typeof value === "number" && Number.isFinite(value)) {
    return Math.trunc(value);
  }
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number.parseInt(value.trim(), 10);
    if (Number.isFinite(parsed)) {
      return parsed;
    }
  }
  return null;
}

async function ensureApprovalIfNeeded(params: {
  sendTransaction: (
    request: WriteContractRequest,
    options?: { trackReceipt?: boolean; chainId?: number }
  ) => Promise<unknown>;
  readContract: (request: {
    address: Address;
    abi: Abi;
    functionName: string;
    args?: readonly unknown[];
  }) => Promise<unknown>;
  owner: Address | string | null;
  tokenAddress?: Address;
  spender?: Address;
  amount: bigint;
  isNativeToken: boolean;
  chainId: number;
}) {
  const {
    sendTransaction,
    readContract,
    owner,
    tokenAddress,
    spender,
    amount,
    isNativeToken,
    chainId,
  } = params;
  if (isNativeToken || !tokenAddress || !spender) {
    return;
  }

  const ownerAddress = normalizeAddressValue(owner);
  if (!ownerAddress) {
    return;
  }

  try {
    const allowance = (await readContract({
      address: tokenAddress,
      abi: erc20Abi,
      functionName: "allowance",
      args: [ownerAddress, spender],
    })) as bigint;
    if (allowance >= amount) {
      return;
    }
  } catch (error) {
    console.warn("Failed to read token allowance", error);
  }

  console.info("Approving ERC20 token", {
    token: tokenAddress,
    spender,
    amount: amount.toString(),
  });

  await sendTransaction(
    {
      address: tokenAddress,
      abi: erc20Abi,
      functionName: "approve",
      args: [spender, amount],
    },
    { trackReceipt: true, chainId }
  );

  console.info("ERC20 approval confirmed, proceeding with deposit/bridge");
}

async function estimateBridgeFee(params: {
  client: AppWalletClient;
  cycleAsset?: Address;
  destinationNetworkId: number;
  destinationVault: Address;
  tokenId: number;
  amount: bigint;
  callData: Hex;
  account?: Address;
}): Promise<{ feeAmount: bigint; estimationLogs: Record<string, unknown> }> {
  const {
    client,
    cycleAsset,
    destinationNetworkId,
    destinationVault,
    tokenId,
    amount,
    callData,
    account,
  } = params;
  if (!cycleAsset) {
    return { feeAmount: 0n, estimationLogs: { skipped: true } };
  }

  try {
    const extendedClient = client.extend(publicActions);
    const [totalFee] = await withTimeout(
      extendedClient.readContract({
        address: cycleAsset,
        abi: estimateBridgeAbi,
        functionName: "estimateBridgeToken",
        args: [
          destinationNetworkId,
          destinationVault,
          tokenId,
          amount,
          callData,
          0n,
        ],
        account,
      }),
      ESTIMATE_BRIDGE_FEE_TIMEOUT_MS
    );
    return {
      feeAmount: totalFee,
      estimationLogs: {
        destinationNetworkId,
        tokenId,
        amount: amount.toString(),
        totalFee: totalFee.toString(),
      },
    };
  } catch (error) {
    console.warn("Failed to estimate bridge fee", error);
    return {
      feeAmount: 0n,
      estimationLogs: {
        destinationNetworkId,
        tokenId,
        amount: amount.toString(),
        warning: "estimation failed",
      },
    };
  }
}

const ESTIMATE_BRIDGE_FEE_TIMEOUT_MS = 10_000;

function withTimeout<T>(
  promise: Promise<T>,
  timeoutMs: number
): Promise<T> {
  if (!Number.isFinite(timeoutMs) || timeoutMs <= 0) {
    return promise;
  }

  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error("Bridge fee estimation timed out."));
    }, timeoutMs);

    promise
      .then((value) => {
        clearTimeout(timer);
        resolve(value);
      })
      .catch((error) => {
        clearTimeout(timer);
        reject(error);
      });
  });
}

type AddressLike =
  | string
  | Address
  | { address?: string | Address }
  | null
  | undefined;

function normalizeAddressValue(value?: AddressLike): Address | undefined {
  if (!value) {
    return undefined;
  }

  if (typeof value === "string") {
    return isAddress(value) ? (value as Address) : undefined;
  }

  if (typeof value === "object" && "address" in value) {
    const raw = (value as { address?: string | Address }).address;
    if (!raw) {
      return undefined;
    }
    if (typeof raw === "string") {
      return isAddress(raw) ? (raw as Address) : undefined;
    }
    return raw;
  }

  return value as Address;
}

function resolveBridgeContract(params: {
  chain: SupportedChain;
  fallback?: ChainContractsConfig;
}): Address | undefined {
  const { chain, fallback } = params;
  return (
    normalizeAddressValue(chain.bridgeContract) ??
    normalizeAddressValue(fallback?.bridgeContract) ??
    normalizeAddressValue(fallback?.cycleAsset)
  );
}

function resolveDestinationNetworkId(params: {
  chain: SupportedChain;
  sourceFallback?: ChainContractsConfig;
  destinationFallback?: ChainContractsConfig;
}): number | undefined {
  const { chain, sourceFallback, destinationFallback } = params;
  const candidates: Array<number | undefined> = [
    chain.networkId,
    sourceFallback?.networkId,
    sourceFallback?.destinationNetwork,
    destinationFallback?.networkId,
    destinationFallback?.destinationNetwork,
  ];

  for (const candidate of candidates) {
    if (candidate === undefined) {
      continue;
    }
    if (typeof candidate === "number" && Number.isFinite(candidate)) {
      return Math.trunc(candidate);
    }
  }
  return undefined;
}

const chainNetworkCache = new Map<string, Map<number, number>>();
const chainNetworkPromiseCache = new Map<
  string,
  Promise<Map<number, number>>
>();

async function resolveVaultNetworkIdFromCommonChains(
  chainId: number,
  baseUrl: string
): Promise<number | undefined> {
  if (!Number.isFinite(chainId)) {
    return undefined;
  }

  try {
    const map = await ensureChainNetworkMap(baseUrl);
    return map.get(Math.trunc(chainId));
  } catch (error) {
    console.warn(
      "Failed to resolve vault network id from common chains",
      error
    );
    return undefined;
  }
}

async function ensureChainNetworkMap(
  baseUrl: string
): Promise<Map<number, number>> {
  const cached = chainNetworkCache.get(baseUrl);
  if (cached) {
    return cached;
  }

  let pending = chainNetworkPromiseCache.get(baseUrl);
  if (!pending) {
    pending = fetchCommonChains({ baseUrl })
      .then((chains) => {
        const map = buildChainNetworkMap(chains);
        chainNetworkCache.set(baseUrl, map);
        return map;
      })
      .catch((error) => {
        chainNetworkCache.delete(baseUrl);
        throw error;
      })
      .finally(() => {
        chainNetworkPromiseCache.delete(baseUrl);
      });
    chainNetworkPromiseCache.set(baseUrl, pending);
  }

  return pending;
}

function buildChainNetworkMap(chains: CommonChainDto[]): Map<number, number> {
  const map = new Map<number, number>();
  for (const chain of chains) {
    const chainId = parseChainIdentifier(chain.chain_id);
    const networkId = parseOptionalNumeric(chain.network_id);
    if (chainId !== null && networkId !== undefined) {
      map.set(chainId, networkId);
    }
  }
  return map;
}

function parseChainIdentifier(
  value: CommonChainDto["chain_id"]
): number | null {
  if (typeof value === "number" && Number.isFinite(value)) {
    return Math.trunc(value);
  }
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number.parseInt(value.trim(), 10);
    if (Number.isFinite(parsed)) {
      return parsed;
    }
  }
  return null;
}

function parseOptionalNumeric(
  value: CommonChainDto["network_id"]
): number | undefined {
  if (typeof value === "number" && Number.isFinite(value)) {
    return Math.trunc(value);
  }
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number.parseInt(value.trim(), 10);
    if (Number.isFinite(parsed)) {
      return parsed;
    }
  }
  return undefined;
}
