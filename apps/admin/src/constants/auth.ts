export const ADMIN_CHAIN_ID = 77677;

export const LOGIN_API_PATH = "/v5/manager/login";

export const LOGIN_DOMAIN_NAME = "Cycle Network";
export const LOGIN_DOMAIN_VERSION = "1";
export const LOGIN_VERIFIER_CONTRACT =
  "0x0000000000000000000000000000000000000000";

export const LOGIN_STORAGE_KEY = "cycle-admin-session";

export const LOGIN_TYPED_DATA_TYPES = {
  EIP712Domain: [
    { name: "name", type: "string" },
    { name: "version", type: "string" },
    { name: "chainId", type: "uint256" },
    { name: "verifyingContract", type: "address" },
  ],
  Login: [
    { name: "chain_id", type: "uint256" },
    { name: "timestamp", type: "uint256" },
  ],
} as const;
