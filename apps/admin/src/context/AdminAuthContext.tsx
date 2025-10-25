import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useAccount, useSignTypedData } from "wagmi";
import { ADMIN_API_BASE_URL } from "../constants/env";

import {
  LOGIN_DOMAIN_NAME,
  LOGIN_DOMAIN_VERSION,
  LOGIN_STORAGE_KEY,
  LOGIN_TYPED_DATA_TYPES,
  LOGIN_VERIFIER_CONTRACT,
} from "../constants/auth";
import { requestAdminLogin, setAdminAuthToken } from "../lib/adminApi";
import { resolveErrorMessage } from "../lib/errors";
import type {
  AdminAuthContextValue,
  AdminSession,
  LoginResponseEnvelope,
} from "../types/auth";

const DEFAULT_LOGIN_ERROR_MESSAGE =
  "Unable to complete login. Please try again.";

export const AdminAuthContext = createContext<AdminAuthContextValue | null>(
  null
);

interface AdminAuthProviderProps {
  children: ReactNode;
  apiBaseUrl?: string;
}

export function AdminAuthProvider({
  children,
  apiBaseUrl,
}: AdminAuthProviderProps) {
  const { address, status, isConnected, chainId } = useAccount();
  const { signTypedDataAsync } = useSignTypedData();
  const resolvedApiBaseUrl = useMemo(
    () => apiBaseUrl ?? ADMIN_API_BASE_URL,
    [apiBaseUrl]
  );

  const [session, setSession] = useState<AdminSession | null>(() =>
    loadStoredSession()
  );
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const wasConnectedRef = useRef(false);

  useEffect(() => {
    persistSession(session);
    setAdminAuthToken(session?.jwt ?? null);
  }, [session]);

  useEffect(() => {
    if (!session) {
      return;
    }
    if (isSessionExpired(session)) {
      setSession(null);
      setLoginError(null);
      return;
    }
    if (typeof window === "undefined") {
      return;
    }
    if (typeof session.expiresAt !== "number") {
      return;
    }
    const msUntilExpiry = session.expiresAt * 1000 - Date.now();
    if (msUntilExpiry <= 0) {
      setSession(null);
      setLoginError(null);
      return;
    }
    const timeoutId = window.setTimeout(() => {
      setSession(null);
      setLoginError(null);
    }, msUntilExpiry);
    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [session]);

  useEffect(() => {
    if (!session || !address) {
      return;
    }
    if (!addressesMatch(session.walletAddress, address)) {
      setSession(null);
    }
  }, [address, session]);

  useEffect(() => {
    if (isConnected) {
      wasConnectedRef.current = true;
    }
    if (!session || isConnected) {
      return;
    }
    const isAttemptingConnection =
      status === "connecting" || status === "reconnecting";
    if (isAttemptingConnection) {
      return;
    }
    if (!wasConnectedRef.current) {
      return;
    }
    wasConnectedRef.current = false;
    setSession(null);
    setLoginError(null);
  }, [isConnected, session, status]);

  const login = useCallback(async () => {
    if (!isConnected || !address) {
      const message = "Connect your wallet before logging in.";
      setLoginError(message);
      throw new Error(message);
    }

    if (!chainId) {
      const message =
        "Unable to detect network. Please try reconnecting your wallet.";
      setLoginError(message);
      throw new Error(message);
    }

    const normalizedAddress = address;
    setIsLoggingIn(true);
    setLoginError(null);

    try {
      const timestamp = Math.floor(Date.now() / 1000);
      // Use the currently connected chain ID instead of forcing ADMIN_CHAIN_ID
      const loginTypedDomain = {
        name: LOGIN_DOMAIN_NAME,
        version: LOGIN_DOMAIN_VERSION,
        chainId: BigInt(chainId),
        verifyingContract: LOGIN_VERIFIER_CONTRACT,
      } as const;
      const loginTypedMessage = {
        chain_id: BigInt(chainId),
        timestamp: BigInt(timestamp),
      } as const;

      if (process.env.NODE_ENV !== "production") {
        // eslint-disable-next-line no-console
        console.log("[AdminLogin] Signing payload", {
          domain: loginTypedDomain,
          types: LOGIN_TYPED_DATA_TYPES,
          primaryType: "Login",
          message: loginTypedMessage,
        });
      }

      const signature = await signTypedDataAsync({
        domain: loginTypedDomain,
        types: LOGIN_TYPED_DATA_TYPES,
        primaryType: "Login",
        message: loginTypedMessage,
      });

      const response = await requestAdminLogin({
        chainId,
        timestamp,
        walletAddress: normalizedAddress,
        signature,
        baseUrl: resolvedApiBaseUrl,
      });

      const jwtCandidate = response?.data?.jwt ?? response?.data?.token;
      const jwt =
        typeof jwtCandidate === "string" && jwtCandidate.length > 0
          ? jwtCandidate
          : undefined;

      if (!jwt) {
        throw new Error("Login response did not include a JWT.");
      }

      const expiresAt = resolveSessionExpiry({
        response,
        jwt,
      });

      const nextSession: AdminSession = {
        walletAddress: normalizedAddress,
        signature,
        timestamp,
        jwt,
        expiresAt,
        response,
      };
      setSession(nextSession);
      setLoginError(null);
    } catch (error) {
      setLoginError(resolveErrorMessage(error, DEFAULT_LOGIN_ERROR_MESSAGE));
      throw error;
    } finally {
      setIsLoggingIn(false);
    }
  }, [address, resolvedApiBaseUrl, isConnected, signTypedDataAsync, chainId]);

  const logout = useCallback(() => {
    wasConnectedRef.current = false;
    setSession(null);
    setLoginError(null);
    setAdminAuthToken(null);
  }, []);

  const value = useMemo<AdminAuthContextValue>(
    () => ({
      session,
      isAuthenticated: session !== null,
      isLoggingIn,
      loginError,
      login,
      logout,
    }),
    [session, isLoggingIn, loginError, login, logout]
  );

  return (
    <AdminAuthContext.Provider value={value}>
      {children}
    </AdminAuthContext.Provider>
  );
}

function loadStoredSession(): AdminSession | null {
  if (typeof window === "undefined") {
    return null;
  }
  try {
    const rawValue = window.localStorage.getItem(LOGIN_STORAGE_KEY);
    if (!rawValue) {
      return null;
    }
    const parsed: unknown = JSON.parse(rawValue);
    if (isStoredSession(parsed)) {
      if (isSessionExpired(parsed)) {
        window.localStorage.removeItem(LOGIN_STORAGE_KEY);
        return null;
      }
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

function persistSession(session: AdminSession | null) {
  if (typeof window === "undefined") {
    return;
  }
  if (!session) {
    window.localStorage.removeItem(LOGIN_STORAGE_KEY);
    return;
  }
  window.localStorage.setItem(LOGIN_STORAGE_KEY, JSON.stringify(session));
}

function isStoredSession(candidate: unknown): candidate is AdminSession {
  if (typeof candidate !== "object" || candidate === null) {
    return false;
  }
  const session = candidate as Partial<AdminSession>;
  if (
    typeof session.walletAddress !== "string" ||
    typeof session.signature !== "string" ||
    typeof session.timestamp !== "number"
  ) {
    return false;
  }

  if (session.jwt !== undefined && typeof session.jwt !== "string") {
    return false;
  }

  if (
    session.expiresAt !== undefined &&
    (typeof session.expiresAt !== "number" || Number.isNaN(session.expiresAt))
  ) {
    return false;
  }

  if (
    session.response !== undefined &&
    (typeof session.response !== "object" || session.response === null)
  ) {
    return false;
  }

  return true;
}

function addressesMatch(a: string, b: string): boolean {
  return a.trim().toLowerCase() === b.trim().toLowerCase();
}

function resolveSessionExpiry(params: {
  response: LoginResponseEnvelope;
  jwt: string;
}): number | undefined {
  const { response, jwt } = params;
  const expiresAtResponse = (response?.data as { expires_at?: unknown })
    ?.expires_at;
  const expiresAtNumber = normalizeExpiryValue(expiresAtResponse);
  if (expiresAtNumber !== undefined) {
    return expiresAtNumber;
  }

  const jwtExpiry = extractJwtExpiry(jwt);
  if (jwtExpiry !== undefined) {
    return jwtExpiry;
  }

  return undefined;
}

function normalizeExpiryValue(value: unknown): number | undefined {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }
  if (typeof value === "string" && value.trim().length > 0) {
    const parsed = Number(value);
    if (!Number.isNaN(parsed)) {
      return parsed;
    }
  }
  return undefined;
}

function extractJwtExpiry(jwt: string): number | undefined {
  const parts = jwt.split(".");
  if (parts.length < 2) {
    return undefined;
  }
  const payload = parts[1];
  try {
    const json = JSON.parse(decodeBase64Url(payload));
    return normalizeExpiryValue((json as { exp?: unknown }).exp);
  } catch {
    return undefined;
  }
}

function decodeBase64Url(value: string): string {
  const base64 = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
  const globalAtob =
    typeof globalThis !== "undefined" &&
    typeof (globalThis as unknown as { atob?: (value: string) => string })
      .atob === "function"
      ? (globalThis as unknown as { atob: (value: string) => string }).atob
      : undefined;
  if (globalAtob) {
    return globalAtob(padded);
  }
  const globalBuffer =
    typeof globalThis !== "undefined" &&
    (
      globalThis as unknown as {
        Buffer?: {
          from?: (
            input: string,
            encoding: string
          ) => { toString: (encoding: string) => string };
        };
      }
    ).Buffer;
  if (globalBuffer && typeof globalBuffer.from === "function") {
    return globalBuffer.from(padded, "base64").toString("binary");
  }
  throw new Error("Base64 decoding is not supported in this environment.");
}

function isSessionExpired(session: AdminSession): boolean {
  if (
    typeof session.expiresAt !== "number" ||
    Number.isNaN(session.expiresAt)
  ) {
    return false;
  }
  const nowSeconds = Math.floor(Date.now() / 1000);
  return session.expiresAt <= nowSeconds;
}
