import {
  API_URL_ENV_KEY,
  DEFAULT_API_BASE_URL,
  createHttpClient,
} from "cycle-unit";

import { LOGIN_API_PATH } from "../constants/auth";
import type {
  AdminAppInfoEnvelope,
  AdminAppDetailEnvelope,
  AdminAppUpdateRequest,
  AdminAppDetailUpdateRequest,
  AdminAppCreateEnvelope,
  AdminAppCreateRequest,
} from "../types/app";
import type { LoginRequest, LoginResponseEnvelope } from "../types/auth";

const envBaseUrl = resolveBaseUrl();

const adminApiClient = createHttpClient({
  baseUrl: envBaseUrl ?? DEFAULT_API_BASE_URL,
});

let authToken: string | null = null;

function resolveBaseUrl(): string | undefined {
  if (typeof import.meta === "undefined" || !import.meta.env) {
    return undefined;
  }
  const env = import.meta.env as Record<string, string | undefined>;
  const candidateKeys = [
    "VITE_ADMIN_API_URL",
    "VITE_CYCLE_API_URL",
    `VITE_${API_URL_ENV_KEY}`,
    `NEXT_PUBLIC_${API_URL_ENV_KEY}`,
    API_URL_ENV_KEY,
  ];

  for (const key of candidateKeys) {
    const value = env[key];
    if (typeof value === "string" && value.trim().length > 0) {
      return value.trim();
    }
  }

  return undefined;
}

export async function requestAdminLogin(
  params: LoginRequest
): Promise<LoginResponseEnvelope> {
  const response = await adminApiClient.post(LOGIN_API_PATH, {
    chain_id: params.chainId,
    timestamp: params.timestamp,
    wallet_address: params.walletAddress,
    signature: params.signature,
  });
  return adminApiClient.json<LoginResponseEnvelope>(response);
}

export function setAdminAuthToken(token: string | null) {
  authToken = token ?? null;
}

export function getAdminAuthToken(): string | null {
  return authToken;
}

export function buildAdminAuthHeaders(token?: string): Record<string, string> {
  const value = token ?? authToken;
  if (!value) {
    return {};
  }
  return { jwt: value };
}

export async function fetchAdminAppInfo(
  params: {
    token?: string;
    signal?: AbortSignal;
  } = {}
): Promise<AdminAppInfoEnvelope> {
  const headers = buildAdminAuthHeaders(params.token);
  const response = await adminApiClient.get("/v5/app/info", {
    headers,
    signal: params.signal,
  });
  return adminApiClient.json<AdminAppInfoEnvelope>(response);
}

export async function updateAdminAppInfo(params: {
  data: AdminAppUpdateRequest;
  token?: string;
  signal?: AbortSignal;
}): Promise<AdminAppInfoEnvelope> {
  const headers = buildAdminAuthHeaders(params.token);
  const response = await adminApiClient.post(
    "/v5/app/update_info",
    params.data,
    {
      headers,
      signal: params.signal,
    }
  );
  return adminApiClient.json<AdminAppInfoEnvelope>(response);
}

export async function fetchAdminAppDetail(
  params: {
    token?: string;
    signal?: AbortSignal;
  } = {}
): Promise<AdminAppDetailEnvelope> {
  const headers = buildAdminAuthHeaders(params.token);
  const response = await adminApiClient.get("/v5/app/detail", {
    headers,
    signal: params.signal,
  });
  return adminApiClient.json<AdminAppDetailEnvelope>(response);
}

export async function updateAdminAppDetail(params: {
  data: AdminAppDetailUpdateRequest;
  token?: string;
  signal?: AbortSignal;
}): Promise<AdminAppDetailEnvelope> {
  const headers = buildAdminAuthHeaders(params.token);
  const parsedAppId = Number(params.data.appId);
  const appIdValue = Number.isFinite(parsedAppId)
    ? parsedAppId
    : params.data.appId;
  const payload = {
    app_id: appIdValue,
    managers: params.data.managers,
    tokens: params.data.tokens,
  };
  const response = await adminApiClient.post("/v5/app/update_detail", payload, {
    headers,
    signal: params.signal,
  });
  return adminApiClient.json<AdminAppDetailEnvelope>(response);
}

export async function createAdminApp(params: {
  data: AdminAppCreateRequest;
  token?: string;
  signal?: AbortSignal;
}): Promise<AdminAppCreateEnvelope> {
  const headers = buildAdminAuthHeaders(params.token);
  const response = await adminApiClient.post("/v5/app/create", params.data, {
    headers,
    signal: params.signal,
  });
  return adminApiClient.json<AdminAppCreateEnvelope>(response);
}
