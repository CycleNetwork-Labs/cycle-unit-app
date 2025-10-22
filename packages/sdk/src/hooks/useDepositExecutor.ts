import { useCallback, useEffect, useRef, useState } from "react";
import {
  encodeFunctionData,
  parseUnits,
  isAddress,
  publicActions,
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
import { cycleAssetAbi, estimateBridgeAbi, erc20Abi, vaultAbi } from "../integrations/wagmi/abi";
import type { DepositAction } from "../types/transaction";
import type { SupportedChain, TokenWithChains } from "../types/token";

const UNKNOWN_ERROR_MESSAGE = "Transaction failed. Please try again.";

interface DepositExecutorOptions {
  vaultChainId?: number;
  vaultAddress?: string;
  contractMap?: Record<number, ChainContractsConfig>;
  onComplete?: (action: DepositAction) => void;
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
  abi: unknown;
  functionName: string;
  args?: readonly unknown[];
  value?: bigint;
  account?: Address | null;
};

export function useDepositExecutor(
  options: DepositExecutorOptions = {}
): DepositExecutorResult {
  const vaultChainId = options.vaultChainId ?? DEFAULT_PRIMARY_CHAIN_ID;
  const contractOverrides = options.contractMap;
  const vaultAddressOverride = options.vaultAddress;
  const onComplete = options.onComplete;

  const { address } = useAccount();
  const { switchChainAsync } = useSwitchChain();
  const walletClientQuery = useWalletClient();

  const [pendingHash, setPendingHash] = useState<Hex | null>(null);
  const pendingResolverRef = useRef<{
    resolve: () => void;
    reject: (error: Error) => void;
  } | null>(null);

  const waitForReceiptQuery = useWaitForTransactionReceipt({
    hash: pendingHash ?? undefined,
    query: {
      enabled: Boolean(pendingHash),
      refetchInterval: 1_000,
    },
  });

  const waitForTransactionCompletion = useCallback(
    (hash: Hex) =>
      new Promise<void>((resolve, reject) => {
        pendingResolverRef.current = { resolve, reject };
        setPendingHash(hash);
      }),
    []
  );

  useEffect(() => {
    if (!pendingHash || !pendingResolverRef.current) {
      return;
    }

    if (waitForReceiptQuery.isError) {
      const error =
        (waitForReceiptQuery.error as Error | undefined) ??
        new Error("Transaction failed.");
      pendingResolverRef.current.reject(error);
      pendingResolverRef.current = null;
      setPendingHash(null);
      return;
    }

    if (waitForReceiptQuery.isSuccess) {
      pendingResolverRef.current.resolve();
      pendingResolverRef.current = null;
      setPendingHash(null);
    }
  }, [
    pendingHash,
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
      setPendingHash(null);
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
      if (!workingClient) {
        throw new Error("Wallet client unavailable. Connect your wallet.");
      }

      setIsExecuting(true);
      setError(null);

      try {
        if (workingClient.chain?.id !== sourceChainId && switchChainAsync) {
          await switchChainAsync({ chainId: sourceChainId });
          const refreshed = (await walletClientQuery.refetch?.())?.data;
          workingClient = (refreshed ?? walletClientQuery.data ?? workingClient) as
            | AppWalletClient
            | undefined;
        }

        if (!workingClient) {
          throw new Error("Unable to resolve wallet client for the selected chain.");
        }

        const activeClient = workingClient;
        const defaultAccount = activeClient.account ?? address ?? null;
        const extendedClient = activeClient.extend(publicActions);
        const sendTransaction = async (
          request: WriteContractRequest,
          options?: { trackReceipt?: boolean }
        ) => {
          const hash = await activeClient.writeContract({
            ...request,
            chain: activeClient.chain ?? null,
            account: request.account ?? defaultAccount ?? undefined,
          } as WriteContractParams);
          const shouldTrack = options?.trackReceipt ?? false;
          if (shouldTrack) {
            await waitForTransactionCompletion(hash);
          } else {
            await extendedClient.waitForTransactionReceipt({ hash });
          }
          return hash;
        };
        const readContract = <TResult,>(request: {
          address: Address;
          abi: unknown;
          functionName: string;
          args?: readonly unknown[];
        }) => extendedClient.readContract<TResult>(request);

        const decimals = chain.decimals ?? token.decimals ?? 18;
        const parsedAmount = parseUnits(amount, decimals);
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

        if (isPrimaryChain) {
          await ensureApprovalIfNeeded({
            sendTransaction,
            readContract,
            owner: defaultAccount ?? address ?? null,
            tokenAddress,
            spender: vaultAddress,
            amount: parsedAmount,
            isNativeToken,
          });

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

          await sendTransaction(depositRequest, { trackReceipt: true });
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
            (await resolveVaultNetworkIdFromCommonChains(vaultChainId)) ??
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
          });

          const callData = encodeFunctionData({
            abi: vaultAbi,
            functionName: "deposit",
            args: [address, baseTokenAddress, parsedAmount],
          });

          const { feeAmount, estimationLogs } = await estimateBridgeFee({
            client: activeClient,
            cycleAsset: bridgeContract,
            destinationNetworkId,
            callData,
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

          await sendTransaction(bridgeRequest, { trackReceipt: true });
        }

        onComplete?.({
          amount,
          token,
          chain,
        });
      } catch (err) {
        const errorObject = err instanceof Error ? err : new Error(String(err));
        console.error("Deposit execution failed", errorObject);
        const publicMessage = errorObject.message?.split("\n")[0] ?? UNKNOWN_ERROR_MESSAGE;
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

function resolveTokenId(
  chain: SupportedChain,
  token: TokenWithChains
): number {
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
    options?: { trackReceipt?: boolean }
  ) => Promise<unknown>;
  readContract: <TResult>(
    request: {
      address: Address;
      abi: unknown;
      functionName: string;
      args?: readonly unknown[];
    }
  ) => Promise<TResult>;
  owner: Address | string | null;
  tokenAddress?: Address;
  spender?: Address;
  amount: bigint;
  isNativeToken: boolean;
}) {
  const {
    sendTransaction,
    readContract,
    owner,
    tokenAddress,
    spender,
    amount,
    isNativeToken,
  } = params;
  if (isNativeToken || !tokenAddress || !spender) {
    return;
  }

  const ownerAddress = normalizeAddressValue(owner);
  if (!ownerAddress) {
    return;
  }

  try {
    const allowance = (await readContract<bigint>({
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

  await sendTransaction(
    {
      address: tokenAddress,
      abi: erc20Abi,
      functionName: "approve",
      args: [spender, amount],
    },
    { trackReceipt: false }
  );
}

async function estimateBridgeFee(params: {
  client: AppWalletClient;
  cycleAsset?: Address;
  destinationNetworkId: number;
  callData: Hex;
}): Promise<{ feeAmount: bigint; estimationLogs: Record<string, unknown> }> {
  const { client, cycleAsset, destinationNetworkId, callData } = params;
  if (!cycleAsset) {
    return { feeAmount: 0n, estimationLogs: { skipped: true } };
  }

  try {
    const extendedClient = client.extend(publicActions);
    const [totalFee] = await extendedClient.readContract({
      address: cycleAsset,
      abi: estimateBridgeAbi,
      functionName: "estimateBridgeToken",
      args: [
        destinationNetworkId,
        ZERO_ADDRESS,
        0,
        0n,
        callData,
        0n,
      ],
    });
    return {
      feeAmount: totalFee,
      estimationLogs: {
        destinationNetworkId,
        totalFee: totalFee.toString(),
      },
    };
  } catch (error) {
    console.warn("Failed to estimate bridge fee", error);
    return {
      feeAmount: 0n,
      estimationLogs: {
        destinationNetworkId,
        warning: "estimation failed",
      },
    };
  }
}

function normalizeAddressValue(value?: string | Address): Address | undefined {
  if (!value) {
    return undefined;
  }
  if (typeof value === "string") {
    return isAddress(value) ? (value as Address) : undefined;
  }
  return value;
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

let cachedChainNetworks: Map<number, number> | null = null;
let chainNetworksPromise: Promise<Map<number, number>> | null = null;

async function resolveVaultNetworkIdFromCommonChains(
  chainId: number
): Promise<number | undefined> {
  if (!Number.isFinite(chainId)) {
    return undefined;
  }

  try {
    const map = await ensureChainNetworkMap();
    return map.get(Math.trunc(chainId));
  } catch (error) {
    console.warn("Failed to resolve vault network id from common chains", error);
    return undefined;
  }
}

async function ensureChainNetworkMap(): Promise<Map<number, number>> {
  if (cachedChainNetworks) {
    return cachedChainNetworks;
  }

  if (!chainNetworksPromise) {
    chainNetworksPromise = fetchCommonChains().then((chains) =>
      buildChainNetworkMap(chains)
    );
  }

  try {
    const map = await chainNetworksPromise;
    cachedChainNetworks = map;
    return map;
  } finally {
    chainNetworksPromise = null;
  }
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
