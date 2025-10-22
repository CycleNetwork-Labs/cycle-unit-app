import { DEFAULT_API_BASE_URL, API_URL_ENV_KEY } from "./constants";
import { createHttpClient } from "./http";
import type {
  CommonChainDto,
  CommonChainsEnvelope,
  VaultAssetChainDto,
  VaultAssetDto,
  VaultAssetsEnvelope,
} from "../types/api";
import type { TokenWithChains } from "../types/token";
import { isAddress } from "viem";

const envBaseUrl =
  typeof process !== "undefined" && typeof process.env === "object"
    ? process.env[API_URL_ENV_KEY] ??
      process.env[`NEXT_PUBLIC_${API_URL_ENV_KEY}`] ??
      process.env[`VITE_${API_URL_ENV_KEY}`]
    : undefined;

const resolvedBaseUrl = envBaseUrl ?? DEFAULT_API_BASE_URL;

const apiClient = createHttpClient({
  baseUrl: resolvedBaseUrl,
});

const EMPTY_TOKEN_LIST: TokenWithChains[] = [];

export async function fetchVaultAssets(params: {
  vault: string;
  signal?: AbortSignal;
}): Promise<TokenWithChains[]> {
  const { vault, signal } = params;
  if (!vault) {
    return [];
  }
  return fetchAssets({
    query: new URLSearchParams({ vault }),
    signal,
  });
}

export async function fetchAppAssets(params: {
  appId: string;
  signal?: AbortSignal;
}): Promise<TokenWithChains[]> {
  const { appId, signal } = params;
  if (!appId) {
    return [];
  }
  return fetchAssets({
    query: new URLSearchParams({ app_id: appId }),
    signal,
  });
}

export async function fetchCommonChains(params: {
  signal?: AbortSignal;
} = {}): Promise<CommonChainDto[]> {
  const response = await apiClient.get("/v5/common/chains", {
    signal: params.signal,
  });
  const payload = await apiClient.json<CommonChainsEnvelope>(response);
  return normalizeCommonChains(payload);
}

export async function fetchCommonChainIds(params: {
  signal?: AbortSignal;
} = {}): Promise<number[]> {
  const chains = await fetchCommonChains(params);
  const ids = chains
    .map((chain) => parseChainId(chain?.chain_id))
    .filter((id): id is number => id !== null);
  return Array.from(new Set(ids));
}

function normalizeVaultAssets(
  payload: VaultAssetsEnvelope | undefined
): TokenWithChains[] {
  const list = extractAssetList(payload);
  if (!list || list.length === 0) {
    return EMPTY_TOKEN_LIST;
  }

  return list
    .map((asset) => mapAssetToToken(asset))
    .filter((token): token is TokenWithChains => token !== null);
}

function extractAssetList(
  payload: VaultAssetsEnvelope | undefined
): VaultAssetDto[] | undefined {
  if (!payload) {
    return undefined;
  }

  if (Array.isArray(payload)) {
    return payload;
  }

  if (payload.assets && Array.isArray(payload.assets)) {
    return payload.assets;
  }

  if (payload.result && Array.isArray(payload.result)) {
    return payload.result;
  }

  const data = payload.data;
  if (Array.isArray(data)) {
    return data;
  }

  if (data && typeof data === "object") {
    if (Array.isArray(data.list)) {
      return data.list;
    }
    if (Array.isArray(data.items)) {
      return data.items;
    }
    if (Array.isArray((data as { assets?: VaultAssetDto[] }).assets)) {
      return data.assets;
    }
  }

  return undefined;
}

function mapAssetToToken(asset: VaultAssetDto | undefined): TokenWithChains | null {
  if (!asset) {
    return null;
  }

  const value = firstNonEmpty([
    asset.token_address,
    asset.asset_address,
    asset.address,
    asset.asset_id,
    asset.id,
    asset.value,
    asset.asset_symbol,
    asset.asset_name,
    asset.token_symbol,
    asset.display_symbol,
    asset.symbol,
    asset.token_name,
    asset.display_name,
    asset.name,
  ]);

  if (!value) {
    return null;
  }

  const label =
    asset.symbol ??
    asset.token_symbol ??
    asset.asset_symbol ??
    asset.display_symbol ??
    asset.name ??
    asset.asset_name ??
    asset.token_name ??
    asset.display_name ??
    abbreviateValue(value);

  const icon =
    asset.icon ??
    asset.icon_url ??
    asset.logo ??
    asset.logo_url ??
    asset.token_logo ??
    asset.token_logo_url ??
    asset.token_icon ??
    asset.image ??
    asset.image_url ??
    "";

  const usdPrice = parseOptionalNumber(asset.usd_price ?? asset.price);
  const balance = parseOptionalString(
    asset.balance ??
      asset.wallet_balance ??
      asset.token_balance ??
      asset.display_balance
  );
  const decimals = parseOptionalNumber(
    asset.decimals ?? asset.token_decimals ?? asset.asset_decimals
  );
  const chains = normalizeChains(asset.chain_list);
  const tokenId = parseOptionalNumber(
    (asset as { token_id?: number | string }).token_id ?? undefined
  );
  const address = resolveTokenAddress([
    asset.token_address,
    asset.asset_address,
    asset.address,
    asset.asset_id,
    asset.id,
    asset.value,
  ]);

  return {
    value,
    label,
    icon: icon || undefined,
    chains,
    usdPrice,
    balance,
    address: address ?? undefined,
    decimals,
    tokenId,
  };
}

function normalizeChains(
  chainList?:
    | VaultAssetChainDto[]
    | Array<VaultAssetChainDto | string | number>
): TokenWithChains["chains"] {
  if (!Array.isArray(chainList) || chainList.length === 0) {
    return [];
  }

  return chainList
    .map((chain) => mapChainDto(chain))
    .filter(
      (chain): chain is TokenWithChains["chains"][number] => chain !== null
    );
}

function mapChainDto(
  chain?: VaultAssetChainDto | string | number
): TokenWithChains["chains"][number] | null {
  if (!chain) {
    return null;
  }

  if (typeof chain === "string" || typeof chain === "number") {
    const id = String(chain);
    return {
      id,
      name: abbreviateValue(id),
      slug: sanitizeSlug(String(id)),
    };
  }

  const numericChainId = parseChainId(
    (chain.chain_id ?? chain.network_id) as string | number | undefined
  );

  const id = firstNonEmpty([
    typeof chain.chain_id === "number"
      ? String(chain.chain_id)
      : chain.chain_id,
    chain.chain_slug,
    chain.slug,
    chain.chain_name,
    chain.name,
    chain.chain_symbol,
  ]);

  if (!id) {
    return null;
  }

  const name =
    chain.chain_name ??
    chain.name ??
    chain.display_name ??
    chain.chain_symbol ??
    chain.chain_slug ??
    chain.slug ??
    abbreviateValue(id);

  const slug =
    chain.chain_slug ??
    chain.slug ??
    chain.chain_symbol ??
    sanitizeSlug(name);

  const icon =
    chain.icon ??
    chain.icon_url ??
    chain.chain_icon ??
    chain.chain_icon_url ??
    chain.logo ??
    chain.logo_url ??
    chain.chain_logo ??
    chain.chain_logo_url ??
    chain.image ??
    chain.image_url ??
    undefined;

  const chainContractAddress = resolveTokenAddress([
    chain.contract_address,
  ]);
  const bridgeContract = resolveTokenAddress([
    chain.bridge_contract,
  ]);
  const networkId = parseOptionalNumber(chain.network_id);
  const chainDecimals = parseOptionalNumber(
    chain.token_decimals ?? (chain as { decimals?: number | string }).decimals
  );
  const chainTokenId = parseOptionalNumber(
    (chain as { token_id?: number | string }).token_id ?? undefined
  );
  const tokenName = firstNonEmpty([
    chain.token_name,
    chain.display_name,
    chain.chain_symbol,
  ]);
  const tokenSymbol = firstNonEmpty([
    chain.token_symbol,
    chain.chain_symbol,
  ]);

  return {
    id,
    name,
    slug,
    icon,
    chainId: numericChainId ?? undefined,
    contractAddress: chainContractAddress ?? undefined,
    networkId: networkId ?? undefined,
    bridgeContract: bridgeContract ?? undefined,
    decimals: chainDecimals ?? undefined,
    tokenName: tokenName ?? undefined,
    tokenSymbol: tokenSymbol ?? undefined,
    tokenId: chainTokenId ?? undefined,
  };
}

function parseOptionalNumber(value: unknown): number | undefined {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : undefined;
  }
  if (typeof value === "string") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : undefined;
  }
  return undefined;
}

function parseOptionalString(value: unknown): string | undefined {
  if (value === null || value === undefined) {
    return undefined;
  }
  return String(value);
}

function firstNonEmpty(
  values: Array<string | undefined | null>
): string | undefined {
  for (const value of values) {
    if (typeof value === "string" && value.trim() !== "") {
      return value;
    }
  }
  return undefined;
}

function abbreviateValue(value: string): string {
  if (value.length <= 6) {
    return value.toUpperCase();
  }
  return `${value.slice(0, 4).toUpperCase()}…`;
}

function sanitizeSlug(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9-]/g, "");
}

async function fetchAssets(params: {
  query: URLSearchParams;
  signal?: AbortSignal;
}): Promise<TokenWithChains[]> {
  const { query, signal } = params;
  const response = await apiClient.get(
    `/v5/common/assets?${query.toString()}`,
    {
      signal,
    }
  );
  const payload = await apiClient.json<VaultAssetsEnvelope>(response);
  return normalizeVaultAssets(payload);
}

function normalizeCommonChains(
  payload: CommonChainsEnvelope | undefined
): CommonChainDto[] {
  const list = extractCommonChainList(payload);
  if (!list || list.length === 0) {
    return [];
  }
  return list.filter((item): item is CommonChainDto => item !== null);
}

function extractCommonChainList(
  payload: CommonChainsEnvelope | undefined
): CommonChainDto[] | undefined {
  if (!payload) {
    return undefined;
  }

  if (Array.isArray(payload)) {
    return payload;
  }

  if (Array.isArray(payload.chains)) {
    return payload.chains;
  }

  if (Array.isArray(payload.result)) {
    return payload.result;
  }

  const data = payload.data;
  if (!data) {
    return undefined;
  }

  if (Array.isArray(data)) {
    return data;
  }

  if (typeof data === "object") {
    const withChains = data as { chains?: CommonChainDto[] };
    if (Array.isArray(withChains.chains)) {
      return withChains.chains;
    }

    const withList = data as { list?: CommonChainDto[] };
    if (Array.isArray(withList.list)) {
      return withList.list;
    }

    const withItems = data as { items?: CommonChainDto[] };
    if (Array.isArray(withItems.items)) {
      return withItems.items;
    }
  }

  return undefined;
}

function parseChainId(value: string | number | undefined): number | null {
  if (typeof value === "number") {
    if (Number.isFinite(value)) {
      return Math.trunc(value);
    }
    return null;
  }

  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number.parseInt(value.trim(), 10);
    if (Number.isFinite(parsed)) {
      return parsed;
    }
  }

  return null;
}

function resolveTokenAddress(
  candidates: Array<string | undefined | null>
) {
  for (const candidate of candidates) {
    if (typeof candidate !== "string") {
      continue;
    }
    const trimmed = candidate.trim();
    if (isAddress(trimmed)) {
      return trimmed as `0x${string}`;
    }
  }
  return null;
}
