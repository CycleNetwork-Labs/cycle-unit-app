# react-components-starter

A starter for creating a React component library.

## Cycle Unit SDK Usage

Embed the `Deposit` component from the SDK and pass your application specific
configuration. The vault chain id and vault contract must be provided so cross-chain deposits resolve correctly. The widget automatically consumes the `network_id`
and `bridge_contract` fields returned by the assets API, so no local mappings are required.

```tsx
import { Deposit } from "cycle-unit";

<Deposit
  appId="your-app-id"
  walletConnectProjectId={process.env.WALLETCONNECT_ID}
  vaultChainId={11155111}
  vaultContract="0xB31D0B318e88cE2E1664c9522Ed9b09705200D7F"
/>;
```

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
