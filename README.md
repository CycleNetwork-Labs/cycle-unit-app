# react-components-starter

A starter for creating a React component library.

## Cycle Unit SDK Usage

Embed the `Deposit` component from the SDK and pass your application specific
configuration. The vault chain id and vault contract must be provided so cross-chain deposits resolve correctly. The widget automatically consumes the `network_id`
and `bridge_contract` fields returned by the assets API, so no local mappings are required.

**Note:** `apiBaseUrl` is a **required** prop. You must provide it when rendering the `Deposit` or `Withdraw` components. In this repo we surface it through an env variable that is shared by both the admin surface and the SDK examples.

```tsx
import { Deposit, Withdraw } from "cycle-unit";

const apiBaseUrl =
  import.meta.env.VITE_ADMIN_API_BASE_URL ?? "https://api.goose.farm";

<Deposit
  apiBaseUrl={apiBaseUrl}
  appId="your-app-id"
  walletConnectProjectId={process.env.WALLETCONNECT_ID}
  vaultChainId={11155111}
  vaultContract="0xB31D0B318e88cE2E1664c9522Ed9b09705200D7F"
/>

// Withdraw uses the same API base URL
<Withdraw
  apiBaseUrl={apiBaseUrl}
  appId="your-app-id"
  vaultChainId={11155111}
/>
```

## Admin Project Configuration

Create a `.env` file at the repository root and provide the admin backend URL. The Vite config for the admin project is configured to read from this location, and the SDK preview also consumes the same value.

```bash
# .env
VITE_ADMIN_API_BASE_URL=https://api.goose.farm
```

The admin API base URL will fall back to `https://api.goose.farm` if the variable is not present, but keeping it in `.env` makes it easy to point at staging or local environments when needed.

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
