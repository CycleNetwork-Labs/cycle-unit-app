import type { Address } from "viem";

export interface ChainContractsConfig {
  vault?: Address;
  cycleAsset?: Address;
  destinationNetwork?: number;
}

const PRIMARY_CHAIN_ID_ENV_KEYS = [
  "CYCLE_PRIMARY_CHAIN_ID",
  "NEXT_PUBLIC_CYCLE_PRIMARY_CHAIN_ID",
  "VITE_CYCLE_PRIMARY_CHAIN_ID",
] as const;

const DESTINATION_NETWORK_ENV_KEYS = [
  "CYCLE_DESTINATION_NETWORK_ID",
  "NEXT_PUBLIC_CYCLE_DESTINATION_NETWORK_ID",
  "VITE_CYCLE_DESTINATION_NETWORK_ID",
] as const;

function readEnvValue(keys: readonly string[]): string | undefined {
  if (typeof process !== "undefined" && typeof process.env === "object") {
    for (const key of keys) {
      const value = process.env[key];
      if (value !== undefined) {
        return value;
      }
    }
  }

  if (typeof import.meta !== "undefined") {
    const metaEnv = (import.meta as unknown as {
      env?: Record<string, string | undefined>;
    }).env;
    if (metaEnv) {
      for (const key of keys) {
        const value = metaEnv[key];
        if (value !== undefined) {
          return value;
        }
      }
    }
  }

  return undefined;
}

function readNumericEnv(keys: readonly string[]): number | undefined {
  const raw = readEnvValue(keys);
  if (raw === undefined || raw === "") {
    return undefined;
  }
  const parsed = Number(raw);
  if (!Number.isFinite(parsed)) {
    return undefined;
  }
  return Math.trunc(parsed);
}

function resolvePrimaryChainId(): number {
  return readNumericEnv(PRIMARY_CHAIN_ID_ENV_KEYS) ?? 11155111;
}

function resolveDestinationNetworkId(): number {
  return readNumericEnv(DESTINATION_NETWORK_ENV_KEYS) ?? 0;
}

export const DEFAULT_PRIMARY_CHAIN_ID = resolvePrimaryChainId();

const DEFAULT_DESTINATION_NETWORK_ID = resolveDestinationNetworkId();

export const DEFAULT_CHAIN_CONTRACTS: Record<number, ChainContractsConfig> = {
  11155111: {
    vault: "0xB31D0B318e88cE2E1664c9522Ed9b09705200D7F",
    cycleAsset: "0x8F4b4A0FC2ed181fB0161b2014e72669A7C40F9b",
    destinationNetwork: DEFAULT_DESTINATION_NETWORK_ID,
  },
  421614: {
    vault: "0xF25D4960dE6b3a83498bB835Cf6D3C820Da0EC8F",
    cycleAsset: "0x40ea73F0Ef2265010DD3ea90E448A6ae68869094",
    destinationNetwork: DEFAULT_DESTINATION_NETWORK_ID,
  },
};
