import { AppSdkPreview } from "./AppSdkPreview";

interface AppSdkSectionProps {
  appId?: string;
  tokensSignature?: string;
}

export function AppSdkSection({ appId, tokensSignature }: AppSdkSectionProps) {
  return (
    <div className="flex flex-col items-center gap-8">
      <AppSdkPreview appId={appId} refreshKey={tokensSignature} />

      <section className="w-full max-w-[720px] rounded-lg border border-[#121212]/10 bg-white px-6 py-5">
        <h3 className="text-lg font-semibold text-[#121212]">
          Embed the Cycle Unit SDK
        </h3>
        <div className="mt-4 space-y-5 text-base text-[#121212]/70">
          <div>
            <h4 className="text-sm font-semibold uppercase tracking-wide text-[#121212]/60">
              1. Link the workspace package
            </h4>
            <p className="mt-2">
              Create or open an app under <code>apps/</code> and add{" "}
              <code>"cycle-unit": "workspace:*"</code> to its{" "}
              <code>package.json</code>. Keeping everything inside the monorepo
              lets pnpm link the SDK without publishing to npm.
            </p>
          </div>

          <div>
            <h4 className="text-sm font-semibold uppercase tracking-wide text-[#121212]/60">
              2. Run the SDK watcher
            </h4>
            <p className="mt-2">
              Keep <code>pnpm --filter cycle-unit dev</code> running (or use{" "}
              <code>pnpm dev:all</code>) so changes in{" "}
              <code>packages/sdk/</code> rebuild automatically and flow into your
              local apps.
            </p>
          </div>

          <div>
            <h4 className="text-sm font-semibold uppercase tracking-wide text-[#121212]/60">
              3. Render the components
            </h4>
            <p className="mt-2">
              Import <code>Deposit</code> and <code>Withdraw</code> just like a
              published package. Provide the required configuration props from
              your Cycle admin setup:
            </p>
            <ul className="mt-3 list-disc space-y-2 pl-6 text-sm">
              <li>
                <code>appId</code> – copied from the App Info section above.
              </li>
              <li>
                <code>apiBaseUrl</code> – usually{" "}
                <code>import.meta.env.VITE_ADMIN_API_BASE_URL</code>.
              </li>
              <li>
                <code>walletConnectProjectId</code> – your WalletConnect project
                identifier.
              </li>
              <li>
                <code>vaultChainId</code> and <code>vaultContract</code> – the
                target chain and contract that hold deposits.
              </li>
            </ul>
            <p className="mt-3 text-sm text-[#121212]/60">
              Replace every placeholder in the example below with values from
              your own environment before shipping.
            </p>
            <div className="mt-4 space-y-3 rounded-md border border-[#121212]/10 bg-[#f7f8f9] p-4 text-sm text-[#121212]/80">
              <pre className="overflow-x-auto text-xs leading-relaxed">
                <code>{`import { Deposit, Withdraw } from "cycle-unit";

const apiBaseUrl = import.meta.env.VITE_ADMIN_API_BASE_URL ?? "<your-fallback-api>";
const walletConnectProjectId = "<your-walletconnect-project-id>";
const appId = "<your-app-id>";
const vaultChainId = 11155111; // replace with the chain that holds your vault
const vaultContract = "<your-vault-contract-address>";

// Optional: override contracts or tokens, wire callbacks, etc.

export function Example() {
  return (
    <>
      <Deposit
        apiBaseUrl={apiBaseUrl}
        appId={appId}
        walletConnectProjectId={walletConnectProjectId}
        vaultChainId={vaultChainId}
        vaultContract={vaultContract}
        onDeposit={(action) => console.log("Deposit completed", action)}
      />

      <Withdraw
        apiBaseUrl={apiBaseUrl}
        appId={appId}
        walletConnectProjectId={walletConnectProjectId}
        vaultChainId={vaultChainId}
        vaultContract={vaultContract}
        onWithdraw={(action) => console.log("Withdraw completed", action)}
      />
    </>
  );
}`}</code>
              </pre>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
