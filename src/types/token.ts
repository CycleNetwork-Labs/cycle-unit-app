export interface SupportedChain {
  /**
   * Unique identifier used for routing or integrations (e.g. chain slug).
   */
  id: string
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
}
