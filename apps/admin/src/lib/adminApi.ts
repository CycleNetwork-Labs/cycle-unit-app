import { createHttpClient } from "cycle-unit";

import { LOGIN_API_PATH } from "../constants/auth";
import { ADMIN_API_BASE_URL } from "../constants/env";
import type {
  AdminAppInfoEnvelope,
  AdminAppDetailEnvelope,
  AdminAppUpdateRequest,
  AdminAppDetailUpdateRequest,
  AdminAppCreateEnvelope,
  AdminAppCreateRequest,
} from "../types/app";
import type { LoginRequest, LoginResponseEnvelope } from "../types/auth";

const clientCache = new Map<string, ReturnType<typeof createHttpClient>>();

let authToken: string | null = null;

function getAdminApiClient(baseUrl?: string) {
  const resolved =
    typeof baseUrl === "string" && baseUrl.trim().length > 0
      ? baseUrl.trim()
      : ADMIN_API_BASE_URL;
  let client = clientCache.get(resolved);
  if (!client) {
    client = createHttpClient({ baseUrl: resolved });
    clientCache.set(resolved, client);
  }
  return { client, baseUrl: resolved } as const;
}

interface AdminRequestContext {
  baseUrl?: string;
}

export async function requestAdminLogin(
  params: LoginRequest & AdminRequestContext
): Promise<LoginResponseEnvelope> {
  const { client } = getAdminApiClient(params.baseUrl);
  const response = await client.post(LOGIN_API_PATH, {
    chain_id: params.chainId,
    timestamp: params.timestamp,
    wallet_address: params.walletAddress,
    signature: params.signature,
  });
  return client.json<LoginResponseEnvelope>(response);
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
    baseUrl?: string;
  } = {}
): Promise<AdminAppInfoEnvelope> {
  const { client } = getAdminApiClient(params.baseUrl);
  const headers = buildAdminAuthHeaders(params.token);
  const response = await client.get("/v5/app/info", {
    headers,
    signal: params.signal,
  });
  return client.json<AdminAppInfoEnvelope>(response);
}

export async function updateAdminAppInfo(params: {
  data: AdminAppUpdateRequest;
  token?: string;
  baseUrl?: string;
  signal?: AbortSignal;
}): Promise<AdminAppInfoEnvelope> {
  const { client } = getAdminApiClient(params.baseUrl);
  const headers = buildAdminAuthHeaders(params.token);
  const response = await client.post(
    "/v5/app/update_info",
    params.data as unknown as Record<string, unknown>,
    {
      headers,
      signal: params.signal,
    }
  );
  return client.json<AdminAppInfoEnvelope>(response);
}

export async function fetchAdminAppDetail(
  params: {
    token?: string;
    baseUrl?: string;
    signal?: AbortSignal;
  } = {}
): Promise<AdminAppDetailEnvelope> {
  const { client } = getAdminApiClient(params.baseUrl);
  const headers = buildAdminAuthHeaders(params.token);
  const response = await client.get("/v5/app/detail", {
    headers,
    signal: params.signal,
  });
  return client.json<AdminAppDetailEnvelope>(response);
}

export async function updateAdminAppDetail(params: {
  data: AdminAppDetailUpdateRequest;
  token?: string;
  baseUrl?: string;
  signal?: AbortSignal;
}): Promise<AdminAppDetailEnvelope> {
  const { client } = getAdminApiClient(params.baseUrl);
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
  const response = await client.post("/v5/app/update_detail", payload, {
    headers,
    signal: params.signal,
  });
  return client.json<AdminAppDetailEnvelope>(response);
}

export async function createAdminApp(params: {
  data: AdminAppCreateRequest;
  token?: string;
  baseUrl?: string;
  signal?: AbortSignal;
}): Promise<AdminAppCreateEnvelope> {
  const { client } = getAdminApiClient(params.baseUrl);
  const headers = buildAdminAuthHeaders(params.token);
  const response = await client.post(
    "/v5/app/create",
    params.data as unknown as Record<string, unknown>,
    {
      headers,
      signal: params.signal,
    }
  );
  return client.json<AdminAppCreateEnvelope>(response);
}
