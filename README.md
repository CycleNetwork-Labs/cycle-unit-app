# react-components-starter

A starter for creating a React component library.

## Cycle Unit SDK Usage

Embed the `Deposit` component from the SDK and pass your application specific
configuration. The vault chain id and vault contract must be provided so cross-chain deposits resolve correctly. The widget automatically consumes the `network_id`
and `bridge_contract` fields returned by the assets API, so no local mappings are required.

**Note:** `apiBaseUrl` is a **required** prop. You must provide it when rendering the `Deposit` or `Withdraw` components.

```tsx
import { Deposit, Withdraw } from "cycle-unit";

<Deposit
  apiBaseUrl="https://api.goose.farm"
  appId="your-app-id"
  walletConnectProjectId={process.env.WALLETCONNECT_ID}
  vaultChainId={11155111}
  vaultContract="0xB31D0B318e88cE2E1664c9522Ed9b09705200D7F"
/>

// Withdraw uses the same API base URL
<Withdraw
  apiBaseUrl="https://api.goose.farm"
  appId="your-app-id"
  vaultChainId={11155111}
/>
```

## Admin Project Configuration

The admin project uses a separate environment variable for its backend API:

```bash
# Create .env file in apps/admin/
VITE_ADMIN_API_BASE_URL=https://api.goose.farm
```

This allows the SDK's `apiBaseUrl` (used by `<Deposit>` and `<Withdraw>`) to be independent from the admin project's backend API configuration.

## Development

- Install dependencies:

```bash
npm install
```

- Run the admin app with the SDK preview:

```bash
npm run admin
```

- Run all dev targets:

```bash
npm run dev:all
```

- Run the unit tests:

```bash
npm run test
```

- Build the library:

```bash
npm run build
```
