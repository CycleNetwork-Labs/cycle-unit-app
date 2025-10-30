# Cycle Unit Monorepo

Cycle Unit bundles the onchain deposit and withdraw React SDK together with the admin console that manages app configuration. Clone this repository and consume the `cycle-unit` package through the shared pnpm workspace.

---

## Integration Guide

- User integration documentation: https://docs.cyclenetwork.io/developers/cycle-unit-integration-guide

---

## Workspace Layout

- `packages/sdk/` – Cycle Unit React SDK (components, hooks, wagmi integrations, styles, types)
- `apps/admin/` – Vite-powered admin console with a live SDK preview
- `apps/*` – Slot for your own applications that import `cycle-unit`
- `tests/` – Vitest suites plus shared test utilities in `tests/setup.ts`
- `tsconfig.base.json` – TypeScript baseline used by every workspace package

---

## Quick Start

1. **Clone and install**
   ```bash
   git clone <repo-url> cycle-unit
   cd cycle-unit
   pnpm install
   ```
2. **Configure environment** (see [Environment](#environment))
3. **Run everything locally**
   ```bash
   pnpm dev:all
   ```
   This runs the SDK watcher (`pnpm --filter cycle-unit dev`) alongside the admin app on http://localhost:4001.

---

## Environment

Create a `.env` file in the repository root (already gitignored). You can start from the bundled template:

```bash
cp .env.example .env
```

Then update the values as needed:

```dotenv
VITE_ADMIN_API_BASE_URL=https://your-api-host.example
VITE_WALLETCONNECT_PROJECT_ID=your-walletconnect-project-id
VITE_VAULT_CHAIN_ID=your-vault-chain-id
VITE_VAULT_CONTRACT=your-vault-contract-address
```

- `VITE_ADMIN_API_BASE_URL` – Drives the admin console and is reused by local SDK previews. Point this at your staging or local API host.
- `VITE_WALLETCONNECT_PROJECT_ID` – WalletConnect Project ID used by the admin surface and SDK to initialize the connect modal. Required when the SDK provides its own Wagmi/RainbowKit providers.
- `VITE_VAULT_CHAIN_ID` – Numeric chain identifier for the vault contract backing deposits in the preview surface.
- `VITE_VAULT_CONTRACT` – Address of the vault contract used by the preview widget.

The admin app and preview read these variables via Vite. If you already expose a WalletConnect Project ID under other common names, the SDK will also attempt to infer it from `NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID` or `WALLETCONNECT_PROJECT_ID`.

> The Vite config in `apps/admin` is set up with `envDir: ".."`, so the admin UI automatically reads variables from the repo root.

---

## Develop the SDK

- `pnpm --filter cycle-unit dev` – build the SDK in watch mode with tsdown
- `pnpm --filter cycle-unit build` – emit production-ready ESM/CJS bundles
- `pnpm typecheck` – strict TypeScript pass for the whole workspace
- `pnpm test` – run the Vitest suite under happy-dom

Changes to the SDK instantly flow into any local app that depends on `cycle-unit` via the pnpm workspace link.

---

## Create a Consumer App inside `apps/`

Consumer apps live alongside the admin console so they can import the unpublished SDK. A typical workflow looks like this:

1. **Scaffold an app**

   ```bash
   pnpm create vite apps/demo --template react-ts
   ```

   The folder name (`demo`) becomes the workspace package name—feel free to pick any slug.

2. **Adopt the workspace config**

   - Update `apps/demo/package.json` with a private name and a workspace dependency on the SDK:
     ```jsonc
     {
       "name": "@cycle/demo",
       "private": true,
       "dependencies": {
         "cycle-unit": "workspace:*",
         "react": "^19.1.0",
         "react-dom": "^19.1.0"
       }
     }
     ```
     Keep any other dependencies Vite generated; the snippet shows only the important bits.
   - Make sure `apps/demo/tsconfig.json` extends the shared base:
     ```json
     {
       "extends": "../../tsconfig.base.json",
       "compilerOptions": {
         "noEmit": true,
         "types": ["vite/client"]
       },
       "include": ["src"]
     }
     ```

3. **Run the new surface**

   ```bash
   pnpm --filter @cycle/demo dev
   ```

   pnpm will reuse the workspace dependency, so updates to `cycle-unit` immediately reflect in your app.

4. **Import the SDK**

```tsx
import { Deposit, Withdraw } from "cycle-unit";

const apiBaseUrl = import.meta.env.VITE_ADMIN_API_BASE_URL;

if (!apiBaseUrl) {
  throw new Error("Missing VITE_ADMIN_API_BASE_URL");
}

const appId = "your-app-id";
const walletConnectProjectId = "your-walletconnect-project-id";
const vaultChainId = -1; // replace with the numeric chain id that holds your vault
const vaultContract = "your-vault-contract-address";
const shouldProvideProviders = true; // set to false when your app already wraps children in Wagmi/RainbowKit providers

<Deposit
  appId={appId}
  apiBaseUrl={apiBaseUrl}
  walletConnectProjectId={walletConnectProjectId}
  vaultChainId={vaultChainId}
  vaultContract={vaultContract}
  shouldProvideProviders={shouldProvideProviders}
  onDeposit={(action) => console.log("Deposit completed", action)}
/>;

<Withdraw
  appId={appId}
  apiBaseUrl={apiBaseUrl}
  walletConnectProjectId={walletConnectProjectId}
  vaultChainId={vaultChainId}
  vaultContract={vaultContract}
  shouldProvideProviders={shouldProvideProviders}
  onWithdraw={(action) => console.log("Withdraw completed", action)}
/>;
```

- `appId` – Identifier copied from the admin surface for the app you are embedding.
- `apiBaseUrl` – Base URL for the Cycle backend; must be defined as `VITE_ADMIN_API_BASE_URL`.
- `walletConnectProjectId` – WalletConnect project identifier used to launch the connect modal.
- `vaultChainId` – Numeric chain ID that backs the vault handling deposits and withdrawals.
- `vaultContract` – Contract address for the vault on the specified chain.
- `shouldProvideProviders` – Controls whether the SDK mounts its own Wagmi/RainbowKit providers. Leaving it undefined lets the SDK auto-detect existing context; keep it `true` when integrating standalone, and set `false` if your application already supplies these wrappers.
