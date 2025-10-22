export const DEFAULT_API_BASE_URL = "https://api.goose.farm";

// Keys only, no secret values here. Consumers can override via options/env.
export const API_URL_ENV_KEY = "CYCLE_API_URL";

import type { Address } from "viem";

export const ZERO_ADDRESS = "0x0000000000000000000000000000000000000000" as Address;
