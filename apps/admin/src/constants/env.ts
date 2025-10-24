const FALLBACK_API_BASE_URL = "https://api.goose.farm";

const rawAdminApiBaseUrl =
  typeof import.meta.env?.VITE_ADMIN_API_BASE_URL === "string"
    ? import.meta.env.VITE_ADMIN_API_BASE_URL
    : undefined;

export const ADMIN_API_BASE_URL =
  rawAdminApiBaseUrl?.trim().length === 0 || !rawAdminApiBaseUrl
    ? FALLBACK_API_BASE_URL
    : rawAdminApiBaseUrl.trim();
