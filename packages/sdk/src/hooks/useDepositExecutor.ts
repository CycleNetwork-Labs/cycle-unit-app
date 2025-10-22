import { useCallback, useMemo, useState } from "react";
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
} from "wagmi";

import type { ChainContractsConfig } from "../constants/contracts";
import {
  DEFAULT_CHAIN_CONTRACTS,
  DEFAULT_PRIMARY_CHAIN_ID,
} from "../constants/contracts";
import { ZERO_ADDRESS } from "../lib/constants";
import { cycleAssetAbi, estimateBridgeAbi, erc20Abi, vaultAbi } from "../integrations/wagmi/abi";
import type { DepositAction } from "../types/transaction";
import type { SupportedChain, TokenWithChains } from "../types/token";

const UNKNOWN_ERROR_MESSAGE = "Transaction failed. Please try again.";

interface DepositExecutorOptions {
  primaryChainId?: number;
  contracts?: Record<number, ChainContractsConfig>;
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
  const primaryChainId = options.primaryChainId ?? DEFAULT_PRIMARY_CHAIN_ID;
  const contracts = useMemo(
    () => ({ ...DEFAULT_CHAIN_CONTRACTS, ...options.contracts }),
    [options.contracts]
  );

  const { address } = useAccount();
  const { switchChainAsync } = useSwitchChain();
  const walletClientQuery = useWalletClient();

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
        const writeAndWait = async (request: WriteContractRequest) => {
          const hash = await activeClient.writeContract({
            ...request,
            chain: activeClient.chain ?? null,
            account: request.account ?? defaultAccount ?? undefined,
          } as WriteContractParams);
          await extendedClient.waitForTransactionReceipt({ hash });
        };

        const decimals = chain.decimals ?? token.decimals ?? 18;
        const parsedAmount = parseUnits(amount, decimals);
        const isPrimaryChain = sourceChainId === primaryChainId;

        const sourceContracts = contracts[sourceChainId] ?? {};
        const primaryContracts = contracts[primaryChainId] ?? {};

        if (!primaryContracts.vault) {
          throw new Error("Primary chain vault contract is not configured.");
        }

        const tokenAddress = resolveTokenAddress(chain, token);
        const isNativeToken = !tokenAddress;

        if (isPrimaryChain) {
          await ensureApprovalIfNeeded({
            writeAndWait,
            tokenAddress,
            spender: primaryContracts.vault,
            amount: parsedAmount,
            isNativeToken,
          });

          const depositRequest: WriteContractRequest = {
            address: primaryContracts.vault,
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
            value: isNativeToken ? parsedAmount.toString() : "0",
          });

          await writeAndWait(depositRequest);
        } else {
          if (!sourceContracts.cycleAsset) {
            throw new Error(
              "CycleAsset contract is not configured for the selected source chain."
            );
          }

          const destinationNetwork =
            sourceContracts.destinationNetwork ?? primaryChainId;
          const destinationNetworkId = Number(destinationNetwork);
          if (!Number.isFinite(destinationNetworkId)) {
            throw new Error("Invalid destination network identifier.");
          }
          const destinationContracts = contracts[destinationNetwork] ?? contracts[primaryChainId] ?? {};
          const destinationVault = destinationContracts.vault ?? primaryContracts.vault;

          if (!destinationVault) {
            throw new Error("Destination vault contract is not configured.");
          }

          const baseChainToken = token.chains.find(
            (entry) => entry.chainId === primaryChainId
          );
          const baseTokenAddress =
            resolveTokenAddress(baseChainToken, token) ?? ZERO_ADDRESS;

          const tokenId = resolveTokenId(chain, token);

          await ensureApprovalIfNeeded({
            writeAndWait,
            tokenAddress,
            spender: sourceContracts.cycleAsset,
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
            cycleAsset: sourceContracts.cycleAsset,
            destinationNetworkId,
            callData,
          });

          const bridgeRequest: WriteContractRequest = {
            address: sourceContracts.cycleAsset,
            abi: cycleAssetAbi,
            functionName: "bridgeToken",
            args: [
              destinationNetworkId,
              address,
              tokenId,
              parsedAmount,
              callData,
              feeAmount,
            ],
          };
          if (isNativeToken) {
            bridgeRequest.value = parsedAmount + feeAmount;
          } else {
            bridgeRequest.value = feeAmount;
          }

          console.info("Executing bridgeToken", {
            contract: bridgeRequest.address,
            args: bridgeRequest.args,
            value: isNativeToken ? parsedAmount.toString() : "0",
            estimationLogs,
          });

          await writeAndWait(bridgeRequest);
        }

        options.onComplete?.({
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
      contracts,
      options,
      primaryChainId,
      switchChainAsync,
      walletClientQuery,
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
  writeAndWait: (request: WriteContractRequest) => Promise<void>;
  tokenAddress?: Address;
  spender?: Address;
  amount: bigint;
  isNativeToken: boolean;
}) {
  const { writeAndWait, tokenAddress, spender, amount, isNativeToken } = params;
  if (isNativeToken || !tokenAddress || !spender) {
    return;
  }

  await writeAndWait({
    address: tokenAddress,
    abi: erc20Abi,
    functionName: "approve",
    args: [spender, amount],
  });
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
