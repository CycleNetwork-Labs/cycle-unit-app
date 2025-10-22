import type { Address } from "viem";

export interface SupportedChain {
  /**
   * Unique identifier used for routing or integrations (e.g. chain slug).
   */
  id: string
  /**
   * Numeric EVM chain id, when available.
   */
  chainId?: number
  /**
   * Human-readable chain name.
   */
  name: string
  /**
   * Short identifier that can be used in URLs or UI labels.
   */
  slug: string
  /**
   * Optional icon for display alongside the chain name.
   */
  icon?: string
  /**
   * Optional token presentation name for this chain.
   */
  tokenName?: string
  /**
   * Optional token symbol for this chain.
   */
  tokenSymbol?: string
  /**
   * Chain-specific contract address (if the token differs per chain).
   */
  contractAddress?: `0x${string}`
  /**
   * Decimals for the token on this chain.
   */
  decimals?: number
  /**
   * Token identifier used by bridge contracts when available.
   */
  tokenId?: number
  /**
   * Network identifier used by bridge contracts.
   */
  networkId?: number
  /**
   * Bridge contract (CycleAsset) address for cross-chain deposits.
   */
  bridgeContract?: Address
}

export interface TokenOption {
  value: string
  label: string
  icon?: string
}

export interface TokenWithChains extends TokenOption {
  chains: SupportedChain[]
  /**
   * Optional USD price for estimating fiat values.
   */
  usdPrice?: number
  /**
   * Optional balance amount for display.
   */
  balance?: string
  /**
   * ERC-20 contract address when applicable.
   */
  address?: string
  /**
   * Token decimals.
   */
  decimals?: number
  /**
   * Token identifier used by bridge contracts when available.
   */
  tokenId?: number
  /**
   * Symbol returned from the asset API.
   */
  tokenSymbol?: string
}
