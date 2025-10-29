const rawAdminApiBaseUrl =
  typeof import.meta.env?.VITE_ADMIN_API_BASE_URL === "string"
    ? import.meta.env.VITE_ADMIN_API_BASE_URL
    : undefined;

if (!rawAdminApiBaseUrl || rawAdminApiBaseUrl.trim().length === 0) {
  throw new Error(
    "Missing VITE_ADMIN_API_BASE_URL. Define it in your environment before starting the admin app."
  );
}

export const ADMIN_API_BASE_URL = rawAdminApiBaseUrl.trim();
