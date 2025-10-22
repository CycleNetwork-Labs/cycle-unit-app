export const APP_INFO_NOT_FOUND_CODE = 50000;

export interface AdminAppInfoRaw {
  app_id?: number | string;
  organisation?: string;
  organization?: string;
  app_name?: string;
  appName?: string;
  website?: string;
  email?: string;
  telegram?: string;
  [key: string]: unknown;
}

export interface AdminAppInfoEnvelope {
  code?: number;
  data?: AdminAppInfoRaw | null;
  message?: string;
  success?: boolean;
  traceId?: string;
  [key: string]: unknown;
}

export interface AdminAppInfo {
  appId: string;
  organisation: string;
  appName: string;
  website: string;
  email: string;
  telegram: string;
}

export interface AdminAppUpdateRequest {
  website: string;
  email: string;
  telegram: string;
}

export class AdminAppInfoMissingError extends Error {
  readonly code = APP_INFO_NOT_FOUND_CODE;

  constructor(message?: string) {
    super(message ?? "Admin app info not found.");
    this.name = "AdminAppInfoMissingError";
  }
}

export interface AdminAppDetailEnvelope<
  Data extends AdminAppDetailRaw | null = AdminAppDetailRaw | null,
> {
  code?: number;
  data?: Data;
  message?: string;
  success?: boolean;
  traceId?: string;
  [key: string]: unknown;
}

export interface AdminAppDetailRaw {
  app_id?: number | string;
  manager_list?: unknown;
  token_list?: unknown;
  [key: string]: unknown;
}

export interface AdminAppDetailTokenChainRaw {
  chain_id?: number | string;
  chain_symbol?: string;
  [key: string]: unknown;
}

export interface AdminAppDetailTokenRaw {
  token_id?: number | string;
  token_symbol?: string;
  token_icon?: string;
  display?: boolean;
  chain_list?: AdminAppDetailTokenChainRaw[] | null;
  [key: string]: unknown;
}

export interface AdminAppDetailToken {
  id: number;
  symbol: string;
  icon?: string;
  display: boolean;
  chains: AdminAppDetailTokenChain[];
}

export interface AdminAppDetailTokenChain {
  id: number;
  symbol: string;
}

export interface AdminAppDetail {
  appId: string;
  managers: string[];
  tokens: AdminAppDetailToken[];
}

export interface AdminAppDetailUpdateRequest {
  appId: string;
  managers: string[];
  tokens: number[];
}

export interface AdminAppCreateRequest {
  app_name: string;
  organisation: string;
}

export interface AdminAppCreateEnvelope {
  code?: number;
  data?: unknown;
  message?: string;
  success?: boolean;
  traceId?: string;
  [key: string]: unknown;
}
