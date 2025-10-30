const rawAdminApiBaseUrl =
  typeof import.meta.env?.VITE_ADMIN_API_BASE_URL === "string"
    ? import.meta.env.VITE_ADMIN_API_BASE_URL
    : undefined;

if (!rawAdminApiBaseUrl || rawAdminApiBaseUrl.trim().length === 0) {
  throw new Error(
    "Missing VITE_ADMIN_API_BASE_URL. Define it in your environment before starting the admin app."
  );
}

const rawVaultChainId =
  typeof import.meta.env?.VITE_VAULT_CHAIN_ID === "string"
    ? import.meta.env.VITE_VAULT_CHAIN_ID
    : undefined;

if (!rawVaultChainId || rawVaultChainId.trim().length === 0) {
  throw new Error(
    "Missing VITE_VAULT_CHAIN_ID. Define it in your environment before starting the admin app."
  );
}

const parsedVaultChainId = Number.parseInt(rawVaultChainId.trim(), 10);

if (Number.isNaN(parsedVaultChainId)) {
  throw new Error(
    `Invalid VITE_VAULT_CHAIN_ID: expected a number but received "${rawVaultChainId}".`
  );
}

const rawVaultContract =
  typeof import.meta.env?.VITE_VAULT_CONTRACT === "string"
    ? import.meta.env.VITE_VAULT_CONTRACT
    : undefined;

if (!rawVaultContract || rawVaultContract.trim().length === 0) {
  throw new Error(
    "Missing VITE_VAULT_CONTRACT. Define it in your environment before starting the admin app."
  );
}

export const ADMIN_API_BASE_URL = rawAdminApiBaseUrl.trim();
export const VAULT_CHAIN_ID = parsedVaultChainId;
export const VAULT_CONTRACT_ADDRESS = rawVaultContract.trim();
