import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useMemo } from "react";
import { fetchAdminAppDetail, updateAdminAppDetail } from "../lib/adminApi";
import { resolveAdminApiBaseUrl } from "../lib/env";
import type {
  AdminAppDetail,
  AdminAppDetailEnvelope,
  AdminAppDetailToken,
  AdminAppDetailTokenChainRaw,
  AdminAppDetailTokenRaw,
  AdminAppDetailUpdateRequest,
} from "../types/app";
import { useAdminAuth } from "./useAdminAuth";

const ADMIN_APP_DETAIL_QUERY_KEY = ["admin-app-detail"] as const;

function toNumber(value: unknown): number | null {
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (typeof value === "string") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function toStringOrEmpty(value: unknown): string {
  if (typeof value === "string") return value;
  if (typeof value === "number") return String(value);
  return "";
}

function normalizeTokenChain(chain: AdminAppDetailTokenChainRaw | undefined): {
  id: number;
  symbol: string;
} | null {
  if (!chain || typeof chain !== "object") return null;
  const id = toNumber(chain.chain_id);
  const symbol = toStringOrEmpty(chain.chain_symbol);
  if (id === null && !symbol) {
    return null;
  }
  return {
    id: id ?? 0,
    symbol,
  };
}

function normalizeToken(
  token: AdminAppDetailTokenRaw | undefined
): AdminAppDetailToken | null {
  if (!token || typeof token !== "object") return null;
  const id = toNumber(token.token_id);
  const symbol = toStringOrEmpty(token.token_symbol);
  if (id === null && !symbol) return null;
  const chainsRaw = Array.isArray(token.chain_list) ? token.chain_list : [];
  const chains = chainsRaw
    .map((chain) => normalizeTokenChain(chain))
    .filter((chain): chain is Required<typeof chain> => chain !== null);

  return {
    id: id ?? 0,
    symbol,
    icon: typeof token.token_icon === "string" ? token.token_icon : undefined,
    display: Boolean(token.display),
    chains,
  };
}

function normalizeEnvelope(
  envelope: AdminAppDetailEnvelope
): AdminAppDetail | null {
  const data = envelope?.data;
  if (!data || typeof data !== "object") {
    return null;
  }

  const appIdRaw = (data as Record<string, unknown>).app_id;
  const appId = toStringOrEmpty(appIdRaw);
  const managersRaw = (data as Record<string, unknown>).manager_list;
  const tokenListRaw = (data as Record<string, unknown>).token_list;

  const managers = Array.isArray(managersRaw)
    ? managersRaw
        .map((value) => toStringOrEmpty(value))
        .filter((value) => value.length > 0)
    : [];

  const tokensRaw = Array.isArray(tokenListRaw) ? tokenListRaw : [];
  const tokens = tokensRaw
    .map((token) => normalizeToken(token as AdminAppDetailTokenRaw))
    .filter((token): token is AdminAppDetailToken => token !== null);

  if (!appId && managers.length === 0 && tokens.length === 0) {
    return null;
  }

  return {
    appId,
    managers,
    tokens,
  };
}

function resolveEnvelopeCode(envelope: AdminAppDetailEnvelope) {
  if (typeof envelope.code === "number") {
    return envelope.code;
  }
  if (envelope.success === false) {
    return -1;
  }
  return 0;
}

export function useAdminAppDetail() {
  const { isAuthenticated, session, logout } = useAdminAuth();
  const token = session?.jwt ?? null;
  const queryClient = useQueryClient();
  const apiBaseUrl = useMemo(() => resolveAdminApiBaseUrl(), []);

  const query = useQuery<AdminAppDetail | null>({
    queryKey: ADMIN_APP_DETAIL_QUERY_KEY,
    enabled: isAuthenticated && Boolean(token),
    staleTime: 30_000,
    queryFn: async () => {
      if (!token) {
        throw new Error("Missing authentication token.");
      }
      try {
        const envelope = await fetchAdminAppDetail({
          token,
          baseUrl: apiBaseUrl,
        });
        const code = resolveEnvelopeCode(envelope);
        if (code !== 0) {
          throw new Error(
            envelope.message ?? "Failed to load app detail information."
          );
        }
        return normalizeEnvelope(envelope) ?? null;
      } catch (error) {
        if (isUnauthorizedError(error)) {
          logout();
          return null;
        }
        throw error;
      }
    },
  });

  const mutation = useMutation({
    mutationFn: async (payload: AdminAppDetailUpdateRequest) => {
      if (!token) {
        throw new Error("Missing authentication token.");
      }
      try {
        const envelope = await updateAdminAppDetail({
          data: payload,
          token,
          baseUrl: apiBaseUrl,
        });
        const code = resolveEnvelopeCode(envelope);
        if (code !== 0) {
          throw new Error(
            envelope.message ?? "Failed to update app detail information."
          );
        }
        return normalizeEnvelope(envelope) ?? null;
      } catch (error) {
        if (isUnauthorizedError(error)) {
          logout();
          return null;
        }
        throw error;
      }
    },
    onSuccess(updatedDetail, variables) {
      queryClient.setQueryData<AdminAppDetail | null | undefined>(
        ADMIN_APP_DETAIL_QUERY_KEY,
        (previous) => {
          if (updatedDetail) {
            return updatedDetail;
          }
          if (previous) {
            return {
              ...previous,
              managers: variables.managers,
              tokens: previous.tokens.map((token) => ({
                ...token,
                display: variables.tokens.includes(token.id),
              })),
            };
          }
          return previous ?? null;
        }
      );
    },
  });

  const isQueryLoading =
    query.status === "pending" || query.fetchStatus === "fetching";
  const isQueryIdle =
    query.status === "pending" && query.fetchStatus === "idle";

  return {
    detail: query.data,
    status: query.status,
    fetchStatus: query.fetchStatus,
    isLoading: isQueryLoading,
    isIdle: isQueryIdle,
    error: query.error,
    isError: query.isError,
    refetch: query.refetch,
    updateDetail: mutation.mutateAsync,
    isUpdating: mutation.isPending,
  };
}

function isUnauthorizedError(error: unknown): boolean {
  if (typeof error === "object" && error !== null) {
    const status = (error as { status?: unknown }).status;
    if (typeof status === "number") {
      return status === 401;
    }
  }
  return false;
}
