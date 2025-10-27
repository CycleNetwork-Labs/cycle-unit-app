# Cycle Unit Monorepo

Cycle Unit bundles the onchain deposit and withdraw React SDK together with the admin console that manages app configuration. The SDK is **not** published to npm—instead, clone this repository and consume the `cycle-unit` package through the shared pnpm workspace.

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

Create a `.env` file in the repository root (already gitignored):

```dotenv
VITE_ADMIN_API_BASE_URL=https://api.goose.farm
```

- `VITE_ADMIN_API_BASE_URL` drives the admin console and is reused by local SDK previews.
- Change the value to point the entire workspace to staging or local API hosts.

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

   const apiBaseUrl =
     import.meta.env.VITE_ADMIN_API_BASE_URL ?? "https://api.goose.farm";

   <Deposit
     appId="your-app-id"
     apiBaseUrl={apiBaseUrl}
     walletConnectProjectId={process.env.WALLETCONNECT_ID}
     vaultChainId={11155111}
     vaultContract="0xB31D0B318e88cE2E1664c9522Ed9b09705200D7F"
     onDeposit={(action) => console.log("Deposit completed", action)}
   />;

   <Withdraw
     appId="your-app-id"
     apiBaseUrl={apiBaseUrl}
     walletConnectProjectId={process.env.WALLETCONNECT_ID}
     vaultChainId={11155111}
     onWithdraw={(action) => console.log("Withdraw completed", action)}
   />;
   ```

---

## Admin Console Notes

- The admin app requires authentication before you can manage app metadata.
- `App SDK` section in the console mirrors your configuration with a live `<Deposit>` preview powered by the local `cycle-unit` build.
- When you change supported tokens in the admin, refresh the preview to exercise the updated SDK state.

---

## Helpful Workspace Commands

- `pnpm dev:all` – run the admin console and the SDK watcher together
- `pnpm build` – build every package (aggregates individual `build` scripts)
- `pnpm --filter cycle-unit build` – build only the SDK
- `pnpm --filter @cycle/admin dev` – launch just the admin console

Keep new tooling inside the workspace so downstream apps stay aligned with the shared configuration.
