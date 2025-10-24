export interface VaultAssetChainDto {
  chain_id?: string | number;
  chain_name?: string;
  network_id?: string | number;
  chain_slug?: string;
  chain_symbol?: string;
  token_name?: string;
  token_symbol?: string;
  contract_address?: string;
  token_decimals?: number | string;
  local_decimals?: number | string;
  decimals?: number | string;
  display_name?: string;
  name?: string;
  slug?: string;
  bridge_contract?: string;
  icon?: string;
  icon_url?: string;
  logo?: string;
  logo_url?: string;
  chain_icon?: string;
  chain_icon_url?: string;
  chain_logo?: string;
  chain_logo_url?: string;
  image?: string;
  image_url?: string;
}

export interface VaultAssetDto {
  id?: string;
  address?: string;
  symbol?: string;
  name?: string;
  value?: string;
  icon?: string;
  icon_url?: string;
  logo?: string;
  logo_url?: string;
  image?: string;
  image_url?: string;
  token_address?: string;
  token_symbol?: string;
  token_name?: string;
  token_icon?: string;
  token_logo?: string;
  token_logo_url?: string;
  asset_symbol?: string;
  display_symbol?: string;
  display_name?: string;
  asset_name?: string;
  asset_id?: string;
  asset_address?: string;
  usd_price?: number | string;
  price?: number | string;
  balance?: number | string;
  wallet_balance?: number | string;
  token_balance?: number | string;
  display_balance?: number | string;
  chain_list?: VaultAssetChainDto[];
  contract_address?: string;
  decimals?: number | string;
  token_decimals?: number | string;
  asset_decimals?: number | string;
}

export type VaultAssetsEnvelope =
  | VaultAssetDto[]
  | {
      data?:
        | VaultAssetDto[]
        | {
            list?: VaultAssetDto[];
            items?: VaultAssetDto[];
            assets?: VaultAssetDto[];
          };
      assets?: VaultAssetDto[];
      result?: VaultAssetDto[];
    };

export interface CommonChainDto {
  chain_id?: string | number;
  chain_name?: string;
  chain_symbol?: string;
  network_id?: string | number;
  bridge_contract?: string;
  chain_icon?: string;
}

export type CommonChainsEnvelope =
  | CommonChainDto[]
  | {
      data?:
        | CommonChainDto[]
        | {
            list?: CommonChainDto[];
            items?: CommonChainDto[];
            chains?: CommonChainDto[];
          };
      chains?: CommonChainDto[];
      result?: CommonChainDto[];
    };

export interface WithdrawBalanceDto {
  tokenSymbol?: string;
  tokenDecimals?: number | string;
  tokenAmount?: string | number;
  feeSymbol?: string;
  feeDecimals?: number | string;
  feeAmount?: string | number;
}

export interface WithdrawBalanceItem {
  tokenSymbol: string;
  tokenDecimals: number;
  tokenAmount: string;
  feeSymbol: string;
  feeDecimals: number;
  feeAmount: string;
}

export interface WithdrawRequestMessageDto {
  tokenSymbol: string;
  amount: string;
  destinationChainId: number;
  chainId: number;
  timestamp: number;
}

export interface WithdrawRequestPayloadDto {
  userAddress: string;
  message: WithdrawRequestMessageDto;
  signature: string;
}

export interface WithdrawRequestResponseDto {
  code: number;
  message: string;
  data?: string;
}

export type WithdrawBalanceEnvelope =
  | WithdrawBalanceDto[]
  | {
      code?: number | string;
      data?:
        | WithdrawBalanceDto[]
        | {
            list?: WithdrawBalanceDto[];
            items?: WithdrawBalanceDto[];
            balances?: WithdrawBalanceDto[];
            result?: WithdrawBalanceDto[];
            data?: WithdrawBalanceDto[];
          };
      balances?: WithdrawBalanceDto[];
      result?: WithdrawBalanceDto[];
    };
