import { DEFAULT_API_BASE_URL, API_URL_ENV_KEY } from './constants'
import { createHttpClient } from './http'
import type { TokenWithChains } from '../types/token'

const resolvedBaseUrl =
  (typeof process !== 'undefined' &&
    typeof process.env === 'object' &&
    (process.env[API_URL_ENV_KEY] ??
      process.env[`NEXT_PUBLIC_${API_URL_ENV_KEY}`] ??
      process.env[`VITE_${API_URL_ENV_KEY}`])) ||
  DEFAULT_API_BASE_URL

const apiClient = createHttpClient({
  baseUrl: resolvedBaseUrl,
})

interface VaultAssetChainDto {
  chain_id?: string | number
  chain_name?: string
  chain_slug?: string
  chain_symbol?: string
  name?: string
  slug?: string
  icon?: string
  icon_url?: string
  logo?: string
  logo_url?: string
}

interface VaultAssetDto {
  id?: string
  address?: string
  symbol?: string
  name?: string
  icon?: string
  icon_url?: string
  logo?: string
  logo_url?: string
  token_address?: string
  token_symbol?: string
  token_name?: string
  token_icon?: string
  token_logo?: string
  token_logo_url?: string
  display_symbol?: string
  display_name?: string
  asset_id?: string
  asset_address?: string
  usd_price?: number | string
  price?: number | string
  balance?: number | string
  wallet_balance?: number | string
  token_balance?: number | string
  display_balance?: number | string
  chain_list?: VaultAssetChainDto[]
}

type VaultAssetsEnvelope =
  | VaultAssetDto[]
  | {
      data?:
        | VaultAssetDto[]
        | {
            list?: VaultAssetDto[]
            items?: VaultAssetDto[]
            assets?: VaultAssetDto[]
          }
      assets?: VaultAssetDto[]
      result?: VaultAssetDto[]
    }

const EMPTY_TOKEN_LIST: TokenWithChains[] = []

export async function fetchVaultAssets(params: {
  vault: string
  signal?: AbortSignal
}): Promise<TokenWithChains[]> {
  const { vault, signal } = params
  const query = new URLSearchParams({ vault })
  const response = await apiClient.get(`/v5/common/assets?${query.toString()}`, {
    signal,
  })
  const payload = await apiClient.json<VaultAssetsEnvelope>(response)
  return normalizeVaultAssets(payload)
}

function normalizeVaultAssets(payload: VaultAssetsEnvelope | undefined): TokenWithChains[] {
  const list = extractAssetList(payload)
  if (!list || list.length === 0) {
    return EMPTY_TOKEN_LIST
  }

  return list
    .map((asset) => mapAssetToToken(asset))
    .filter((token): token is TokenWithChains => token !== null)
}

function extractAssetList(payload: VaultAssetsEnvelope | undefined): VaultAssetDto[] | undefined {
  if (!payload) return undefined

  if (Array.isArray(payload)) {
    return payload
  }

  if (payload.assets && Array.isArray(payload.assets)) {
    return payload.assets
  }

  if (payload.result && Array.isArray(payload.result)) {
    return payload.result
  }

  const data = payload.data
  if (Array.isArray(data)) {
    return data
  }

  if (data && typeof data === 'object') {
    if (Array.isArray(data.list)) {
      return data.list
    }
    if (Array.isArray(data.items)) {
      return data.items
    }
    if (Array.isArray((data as { assets?: VaultAssetDto[] }).assets)) {
      return data.assets
    }
  }

  return undefined
}

function mapAssetToToken(asset: VaultAssetDto | undefined): TokenWithChains | null {
  if (!asset) return null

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
  ])
  if (!value) {
    return null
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
    abbreviateValue(value)

  const icon =
    asset.icon ??
    asset.icon_url ??
    asset.logo ??
    asset.logo_url ??
    asset.token_logo ??
    asset.token_logo_url ??
    asset.token_icon ??
    (asset as { image?: string }).image ??
    (asset as { image_url?: string }).image_url ??
    ''

  const usdPrice = parseOptionalNumber(
    asset.usd_price ?? asset.price,
  )
  const balance = parseOptionalString(
    asset.balance ?? asset.wallet_balance ?? asset.token_balance ?? asset.display_balance,
  )

  const chains = normalizeChains(asset.chain_list)

  return {
    value,
    label,
    icon: icon || undefined,
    chains,
    usdPrice,
    balance,
  }
}

function normalizeChains(chainList?: VaultAssetChainDto[] | Array<VaultAssetChainDto | string | number>): TokenWithChains['chains'] {
  if (!Array.isArray(chainList) || chainList.length === 0) {
    return []
  }

  return chainList
    .map((chain) => mapChainDto(chain))
    .filter((chain): chain is TokenWithChains['chains'][number] => chain !== null)
}

function mapChainDto(chain?: VaultAssetChainDto | string | number): TokenWithChains['chains'][number] | null {
  if (!chain) return null

  if (typeof chain === 'string' || typeof chain === 'number') {
    const id = String(chain)
    return {
      id,
      name: abbreviateValue(id),
      slug: sanitizeSlug(String(id)),
    }
  }

  const id = firstNonEmpty([
    typeof chain.chain_id === 'number'
      ? String(chain.chain_id)
      : chain.chain_id,
    chain.chain_slug,
    chain.slug,
    chain.chain_name,
    chain.name,
    chain.chain_symbol,
  ])
  if (!id) return null

  const name =
    chain.chain_name ??
    chain.name ??
    chain.display_name ??
    chain.chain_symbol ??
    chain.chain_slug ??
    chain.slug ??
    abbreviateValue(id)

  const slug =
    chain.chain_slug ??
    chain.slug ??
    chain.chain_symbol ??
    sanitizeSlug(name)

  const icon =
    chain.icon ??
    chain.icon_url ??
    chain.chain_icon ??
    (chain as { chain_icon_url?: string }).chain_icon_url ??
    chain.logo ??
    chain.logo_url ??
    (chain as { chain_logo?: string }).chain_logo ??
    (chain as { chain_logo_url?: string }).chain_logo_url ??
    (chain as { image?: string }).image ??
    (chain as { image_url?: string }).image_url

  return {
    id,
    name,
    slug,
    icon: icon || undefined,
  }
}

function parseOptionalNumber(value: unknown): number | undefined {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : undefined
  }
  if (typeof value === 'string') {
    const parsed = Number(value)
    return Number.isFinite(parsed) ? parsed : undefined
  }
  return undefined
}

function parseOptionalString(value: unknown): string | undefined {
  if (value === null || value === undefined) return undefined
  return String(value)
}

function firstNonEmpty(values: Array<string | undefined | null>): string | undefined {
  for (const value of values) {
    if (typeof value === 'string' && value.trim() !== '') {
      return value
    }
  }
  return undefined
}

function abbreviateValue(value: string): string {
  if (value.length <= 6) return value.toUpperCase()
  return `${value.slice(0, 4).toUpperCase()}…`
}

function sanitizeSlug(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9-]/g, '')
}
