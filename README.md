# Cycle Unit Monorepo

Cycle Unit ships a React SDK (`packages/sdk`) for embedding deposit and withdraw flows, plus an admin interface (`apps/admin`) for configuring applications. This repository also includes shared configuration, tests, and documentation used by both surfaces.

---

## Quick Start

1. **Install dependencies**
   ```bash
   pnpm install
   ```
2. **Configure environment variables** (see [Environment](#environment))
3. **Run everything locally**
   ```bash
   pnpm dev:all
   ```
   This launches the SDK watcher (`cycle-unit`) and the admin Vite app on port `4001`.

---

## Project Structure

- `packages/sdk/` – public React SDK (components, hooks, types, wagmi integrations)
- `apps/admin/` – admin dashboard that consumes the SDK for live previews
- `tests/` – Vitest suites with shared setup in `tests/setup.ts`
- `packages/sdk/src/styles/` – shared Tailwind tokens and helpers
- `packages/sdk/src/types/` – exported TypeScript contracts for consumers

---

## Environment

Create a `.env` file at the **repository root** (already ignored by git):

```dotenv
VITE_ADMIN_API_BASE_URL=https://api.goose.farm
```

- `VITE_ADMIN_API_BASE_URL` is required by the admin app and is also reused by the SDK examples in this repo.
- If the variable is missing, the code falls back to `https://api.goose.farm`, but keeping it explicit lets you point everything to staging or local services.

> The Vite project in `apps/admin` is configured with `envDir` pointing to the repo root, so the variable is available under `import.meta.env` inside the admin app.

---

## SDK Usage

### Rendering `Deposit`

```tsx
import { Deposit } from "cycle-unit";

const apiBaseUrl =
  import.meta.env.VITE_ADMIN_API_BASE_URL ?? "https://api.goose.farm";

<Deposit
  apiBaseUrl={apiBaseUrl}
  appId="your-app-id"
  walletConnectProjectId={process.env.WALLETCONNECT_ID}
  vaultChainId={11155111}
  vaultContract="0xB31D0B318e88cE2E1664c9522Ed9b09705200D7F"
  rainbowKitAppName="Cycle Admin"
  onDeposit={(action) => console.log("Deposit completed", action)}
/>;
```

### Rendering `Withdraw`

```tsx
import { Withdraw } from "cycle-unit";

const apiBaseUrl =
  import.meta.env.VITE_ADMIN_API_BASE_URL ?? "https://api.goose.farm";

<Withdraw
  apiBaseUrl={apiBaseUrl}
  appId="your-app-id"
  walletConnectProjectId={process.env.WALLETCONNECT_ID}
  vaultChainId={11155111}
  onWithdraw={(action) => console.log("Withdraw completed", action)}
/>;
```
