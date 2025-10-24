import { API_URL_ENV_KEY } from "./constants";

function readEnvVariable(key: string): string | undefined {
  if (typeof process !== "undefined" && typeof process.env === "object") {
    const value =
      process.env[key] ??
      process.env[`NEXT_PUBLIC_${key}`] ??
      process.env[`VITE_${key}`];
    if (typeof value === "string" && value.trim().length > 0) {
      return value.trim();
    }
  }

  const metaEnv =
    typeof import.meta === "object" &&
    import.meta !== null &&
    "env" in import.meta
      ? (import.meta as unknown as {
          env?: Record<string, string | undefined>;
        }).env
      : undefined;

  if (metaEnv && typeof metaEnv === "object") {
    const candidates = [
      key,
      `NEXT_PUBLIC_${key}`,
      `VITE_${key}`,
      `REACT_APP_${key}`,
    ];
    for (const candidate of candidates) {
      const value = metaEnv[candidate];
      if (typeof value === "string" && value.trim().length > 0) {
        return value.trim();
      }
    }
  }

  return undefined;
}

export function resolveEnvApiBaseUrl(): string | undefined {
  return readEnvVariable(API_URL_ENV_KEY);
}

export function resolveApiBaseUrl(
  explicit?: string | null | undefined
): string | undefined {
  if (typeof explicit === "string" && explicit.trim().length > 0) {
    return explicit.trim();
  }
  return resolveEnvApiBaseUrl();
}

export function requireApiBaseUrl(
  explicit?: string | null | undefined
): string {
  const resolved = resolveApiBaseUrl(explicit);
  if (!resolved) {
    throw new Error(
      `Cycle API base URL is not configured. Provide the URL when rendering the Deposit/Withdraw components or set the ${API_URL_ENV_KEY} environment variable.`
    );
  }
  return resolved;
}
