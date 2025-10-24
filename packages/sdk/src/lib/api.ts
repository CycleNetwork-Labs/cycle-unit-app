import { createHttpClient, type JsonBody } from "./http";
import type { TokenWithChains } from "../types/token";
import { isAddress } from "viem";
import type {
  CommonChainDto,
  CommonChainsEnvelope,
  VaultAssetChainDto,
  VaultAssetDto,
  VaultAssetsEnvelope,
  WithdrawBalanceDto,
  WithdrawBalanceEnvelope,
  WithdrawBalanceItem,
  WithdrawRequestPayloadDto,
  WithdrawRequestResponseDto,
} from "../types/api";

const clientCache = new Map<string, ReturnType<typeof createHttpClient>>();

const EMPTY_TOKEN_LIST: TokenWithChains[] = [];
const EMPTY_WITHDRAW_BALANCE_LIST: WithdrawBalanceItem[] = [];

function getClient(baseUrl: string) {
  let client = clientCache.get(baseUrl);
  if (!client) {
    client = createHttpClient({ baseUrl });
    clientCache.set(baseUrl, client);
  }
  return { client, baseUrl } as const;
}

export async function fetchVaultAssets(params: {
  vault: string;
  baseUrl: string;
  signal?: AbortSignal;
}): Promise<TokenWithChains[]> {
  const { vault, signal, baseUrl } = params;
  if (!vault) {
    return [];
  }
  return fetchAssets({
    baseUrl,
    query: new URLSearchParams({ vault }),
    signal,
  });
}

export async function fetchAppAssets(params: {
  appId: string;
  baseUrl: string;
  signal?: AbortSignal;
}): Promise<TokenWithChains[]> {
  const { appId, signal, baseUrl } = params;
  if (!appId) {
    return [];
  }
  return fetchAssets({
    baseUrl,
    query: new URLSearchParams({ app_id: appId }),
    signal,
  });
}

export async function fetchWithdrawBalances(params: {
  userAddress: string;
  baseUrl: string;
  signal?: AbortSignal;
}): Promise<WithdrawBalanceItem[]> {
  const { userAddress, signal, baseUrl } = params;
  const trimmedAddress = userAddress?.trim();
  if (!trimmedAddress) {
    return EMPTY_WITHDRAW_BALANCE_LIST;
  }

  const query = new URLSearchParams({ userAddress: trimmedAddress });
  const { client } = getClient(baseUrl);
  const response = await client.get(`/v5/mock/balance?${query.toString()}`, {
    signal,
  });

  const payload = await client.json<WithdrawBalanceEnvelope>(response);
  const rawBalances = extractWithdrawBalanceList(payload);
  if (!rawBalances.length) {
    return EMPTY_WITHDRAW_BALANCE_LIST;
  }

  return rawBalances
    .map((balance) => normalizeWithdrawBalance(balance))
    .filter((balance): balance is WithdrawBalanceItem => balance !== null);
}

export async function fetchCommonChains(params: {
  baseUrl: string;
  signal?: AbortSignal;
}): Promise<CommonChainDto[]> {
  try {
    const { client } = getClient(params.baseUrl);
    console.log(
      "[fetchCommonChains] Sending request:",
      `${client.baseUrl}/v5/common/chains`
    );
    const response = await client.get("/v5/common/chains", {
      signal: params.signal,
    });
    console.log(
      "[fetchCommonChains] Response status:",
      response.status,
      response.statusText
    );
    const payload = await client.json<CommonChainsEnvelope>(response);
    console.log("[fetchCommonChains] Response data:", payload);
    return normalizeCommonChains(payload);
  } catch (error) {
    console.error("[fetchCommonChains] Request failed:", error);
    throw error;
  }
}

export async function fetchCommonChainIds(params: {
  baseUrl: string;
  signal?: AbortSignal;
}): Promise<number[]> {
  const chains = await fetchCommonChains(params);
  const ids = chains
    .map((chain) => parseChainId(chain?.chain_id))
    .filter((id): id is number => id !== null);
  return Array.from(new Set(ids));
}

export async function submitWithdrawRequest(params: {
  payload: WithdrawRequestPayloadDto;
  baseUrl: string;
  signal?: AbortSignal;
}): Promise<WithdrawRequestResponseDto> {
  const { payload, signal, baseUrl } = params;
  const requestBody: JsonBody = {
    userAddress: payload.userAddress,
    message: {
      tokenSymbol: payload.message.tokenSymbol,
      amount: payload.message.amount,
      destinationChainId: payload.message.destinationChainId,
      chainId: payload.message.chainId,
      timestamp: payload.message.timestamp,
    },
    signature: payload.signature,
  };
  const { client } = getClient(baseUrl);
  const response = await client.post("/v5/mock/withdraw", requestBody, {
    signal,
  });
  const raw = await client.json<WithdrawRequestResponseDto>(response);
  return normalizeWithdrawResponse(raw);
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

function extractWithdrawBalanceList(
  payload: WithdrawBalanceEnvelope | undefined
): WithdrawBalanceDto[] {
  if (!payload) {
    return [];
  }

  if (Array.isArray(payload)) {
    return payload;
  }

  if (Array.isArray(payload.data)) {
    return payload.data;
  }

  if (Array.isArray(payload.balances)) {
    return payload.balances;
  }

  if (Array.isArray(payload.result)) {
    return payload.result;
  }

  const nestedData = payload.data;
  if (nestedData && typeof nestedData === "object") {
    const { list, items, balances, result, data } = nestedData as {
      list?: WithdrawBalanceDto[];
      items?: WithdrawBalanceDto[];
      balances?: WithdrawBalanceDto[];
      result?: WithdrawBalanceDto[];
      data?: WithdrawBalanceDto[];
    };

    if (Array.isArray(list)) {
      return list;
    }
    if (Array.isArray(items)) {
      return items;
    }
    if (Array.isArray(balances)) {
      return balances;
    }
    if (Array.isArray(result)) {
      return result;
    }
    if (Array.isArray(data)) {
      return data;
    }
  }

  return [];
}

function normalizeWithdrawBalance(
  balance: WithdrawBalanceDto | undefined
): WithdrawBalanceItem | null {
  if (!balance) {
    return null;
  }

  const tokenSymbol = sanitizeSymbol(balance.tokenSymbol);
  const feeSymbol = sanitizeSymbol(balance.feeSymbol);

  if (!tokenSymbol || !feeSymbol) {
    return null;
  }

  const tokenDecimals = sanitizeDecimals(balance.tokenDecimals);
  const feeDecimals = sanitizeDecimals(balance.feeDecimals);

  const tokenAmount = sanitizeAmount(balance.tokenAmount);
  const feeAmount = sanitizeAmount(balance.feeAmount);

  if (tokenAmount === null || feeAmount === null) {
    return null;
  }

  return {
    tokenSymbol,
    tokenDecimals,
    tokenAmount,
    feeSymbol,
    feeDecimals,
    feeAmount,
  };
}

function normalizeWithdrawResponse(
  payload: WithdrawRequestResponseDto | undefined
): WithdrawRequestResponseDto {
  if (!payload) {
    return {
      code: 1,
      message: "Unknown response",
      data: undefined,
    };
  }

  const code =
    typeof payload.code === "number"
      ? payload.code
      : Number(payload.code ?? NaN);
  const normalizedCode = Number.isFinite(code) ? code : 1;

  const message =
    typeof payload.message === "string" && payload.message.trim() !== ""
      ? payload.message
      : "Unknown response";

  const data =
    typeof payload.data === "string" && payload.data.trim() !== ""
      ? payload.data
      : undefined;

  return {
    code: normalizedCode,
    message,
    data,
  };
}

function mapAssetToToken(
  asset: VaultAssetDto | undefined
): TokenWithChains | null {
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
  chainList?: VaultAssetChainDto[] | Array<VaultAssetChainDto | string | number>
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
    chain.chain_slug ?? chain.slug ?? chain.chain_symbol ?? sanitizeSlug(name);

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

  const chainContractAddress = resolveTokenAddress([chain.contract_address]);
  const bridgeContract = resolveTokenAddress([chain.bridge_contract]);
  const networkId = parseOptionalNumber(chain.network_id);
  // Prefer local_decimals which reflects the chain-specific token precision
  const chainDecimals = parseOptionalNumber(
    chain.local_decimals ?? chain.token_decimals ?? chain.decimals
  );
  const chainTokenId = parseOptionalNumber(
    (chain as { token_id?: number | string }).token_id ?? undefined
  );
  const tokenName = firstNonEmpty([
    chain.token_name,
    chain.display_name,
    chain.chain_symbol,
  ]);
  const tokenSymbol = firstNonEmpty([chain.token_symbol, chain.chain_symbol]);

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

function sanitizeSymbol(value: unknown): string | null {
  if (typeof value !== "string") {
    return null;
  }
  const trimmed = value.trim();
  if (!trimmed) {
    return null;
  }
  return trimmed;
}

function sanitizeDecimals(value: unknown): number {
  const parsed = parseOptionalNumber(value);
  if (parsed === undefined || Number.isNaN(parsed)) {
    return 18;
  }
  const normalized = Math.floor(parsed);
  if (!Number.isFinite(normalized) || normalized < 0) {
    return 18;
  }
  return normalized;
}

function sanitizeAmount(value: unknown): string | null {
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed) {
      return null;
    }
    try {
      return BigInt(trimmed).toString();
    } catch {
      return null;
    }
  }
  if (typeof value === "number") {
    if (!Number.isFinite(value)) {
      return null;
    }
    return Math.trunc(value).toString();
  }
  if (typeof value === "bigint") {
    return value.toString();
  }
  return null;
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
  baseUrl: string;
  query: URLSearchParams;
  signal?: AbortSignal;
}): Promise<TokenWithChains[]> {
  const { query, signal, baseUrl } = params;
  const { client } = getClient(baseUrl);
  const response = await client.get(`/v5/common/assets?${query.toString()}`, {
    signal,
  });
  const payload = await client.json<VaultAssetsEnvelope>(response);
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

function resolveTokenAddress(candidates: Array<string | undefined | null>) {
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
