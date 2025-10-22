import type { Address } from "viem";

export interface ChainContractsConfig {
  vault?: Address;
  bridgeContract?: Address;
  cycleAsset?: Address;
  networkId?: number;
  destinationNetwork?: number;
}

const PRIMARY_CHAIN_ID_ENV_KEYS = [
  "CYCLE_PRIMARY_CHAIN_ID",
  "NEXT_PUBLIC_CYCLE_PRIMARY_CHAIN_ID",
  "VITE_CYCLE_PRIMARY_CHAIN_ID",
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

export const DEFAULT_PRIMARY_CHAIN_ID = resolvePrimaryChainId();
