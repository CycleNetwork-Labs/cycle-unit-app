import { useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { fetchAdminAppInfo, updateAdminAppInfo } from "../lib/adminApi";
import { resolveAdminApiBaseUrl } from "../lib/env";
import type { AdminAppInfo, AdminAppUpdateRequest } from "../types/app";
import {
  APP_INFO_NOT_FOUND_CODE,
  AdminAppInfoMissingError,
} from "../types/app";
import { useAdminAuth } from "./useAdminAuth";

const ADMIN_APP_INFO_QUERY_KEY = ["admin-app-info"] as const;

function toStringValue(value: unknown): string {
  if (value === null || value === undefined) {
    return "";
  }
  return String(value);
}

function normalizeAdminAppInfo(data: unknown): AdminAppInfo | null {
  if (!data || typeof data !== "object") {
    return null;
  }

  const record = data as Record<string, unknown>;
  const appId =
    record.app_id ?? record.appId ?? record.id ?? record.appIdString;
  const organisation =
    record.organisation ?? record.organization ?? record.org_name;
  const appName = record.app_name ?? record.appName ?? record.name;

  if (
    appId === undefined &&
    appName === undefined &&
    organisation === undefined
  ) {
    return null;
  }

  return {
    appId: toStringValue(appId),
    organisation: toStringValue(organisation),
    appName: toStringValue(appName),
    website: toStringValue(record.website),
    email: toStringValue(record.email),
    telegram: toStringValue(record.telegram),
  };
}

function resolveEnvelopeCode(envelope: { code?: number; success?: boolean }) {
  if (typeof envelope.code === "number") {
    return envelope.code;
  }
  if (envelope.success === false) {
    return -1;
  }
  return 0;
}

export function useAdminAppInfo({ enabled }: { enabled?: boolean } = {}) {
  const { session, isAuthenticated, logout } = useAdminAuth();
  const token = session?.jwt ?? null;
  const queryClient = useQueryClient();
  const apiBaseUrl = useMemo(() => resolveAdminApiBaseUrl(), []);

  const query = useQuery<AdminAppInfo | null>({
    queryKey: ADMIN_APP_INFO_QUERY_KEY,
    enabled: (enabled ?? true) && isAuthenticated && Boolean(token),
    staleTime: 30_000,
    retry(failureCount, error) {
      if (error instanceof AdminAppInfoMissingError) {
        return false;
      }
      return failureCount < 2;
    },
    queryFn: async () => {
      if (!token) {
        throw new Error("Missing authentication token.");
      }
      try {
        const envelope = await fetchAdminAppInfo({
          token,
          baseUrl: apiBaseUrl,
        });
        const code = resolveEnvelopeCode(envelope);

        if (code === APP_INFO_NOT_FOUND_CODE) {
          throw new AdminAppInfoMissingError(envelope.message);
        }
        if (code !== 0) {
          throw new Error(
            envelope.message ?? "Failed to load admin app information."
          );
        }

        return normalizeAdminAppInfo(envelope.data) ?? null;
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
    mutationFn: async (payload: AdminAppUpdateRequest) => {
      if (!token) {
        throw new Error("Missing authentication token.");
      }

      try {
        const envelope = await updateAdminAppInfo({
          data: payload,
          token,
          baseUrl: apiBaseUrl,
        });
        const code = resolveEnvelopeCode(envelope);
        if (code !== 0) {
          throw new Error(
            envelope.message ?? "Failed to update admin app information."
          );
        }
        return normalizeAdminAppInfo(envelope.data) ?? null;
      } catch (error) {
        if (isUnauthorizedError(error)) {
          logout();
          return null;
        }
        throw error;
      }
    },
    onSuccess(updatedInfo, variables) {
      queryClient.setQueryData<AdminAppInfo | null | undefined>(
        ADMIN_APP_INFO_QUERY_KEY,
        (previous) => {
          if (updatedInfo) {
            return updatedInfo;
          }
          if (previous) {
            return {
              ...previous,
              website: variables.website,
              email: variables.email,
              telegram: variables.telegram,
            };
          }
          return previous ?? null;
        }
      );
    },
  });

  const isMissingAppInfo = query.error instanceof AdminAppInfoMissingError;

  const isQueryLoading =
    query.status === "pending" || query.fetchStatus === "fetching";

  const isQueryIdle =
    query.status === "pending" && query.fetchStatus === "idle";

  return {
    appInfo: query.data,
    status: query.status,
    fetchStatus: query.fetchStatus,
    isLoading: isQueryLoading,
    isIdle: isQueryIdle,
    error: query.error,
    isError: query.isError && !isMissingAppInfo,
    isMissingAppInfo,
    refetch: query.refetch,
    updateAppInfo: mutation.mutateAsync,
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
